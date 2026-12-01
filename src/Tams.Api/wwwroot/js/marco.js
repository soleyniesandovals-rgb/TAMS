import { pedir } from "./api.js";
import { borrarSesion, obtenerToken } from "./sesion.js";

/**
 * Marco común de las pantallas privadas.
 * RD-06: el rol solo se usa para navegar; la autorización real la decide la API.
 */
async function iniciarMarco() {
  if (!obtenerToken()) {
    location.assign("/index.html");
    return null;
  }

  let usuario;
  try {
    usuario = await pedir("GET", "/api/cuentas/yo");
  } catch {
    // api.js ya borró la sesión y redirigió cuando la respuesta fue 401.
    return null;
  }

  const ruta = location.pathname;
  const inicioDelRol =
    usuario?.rol === "Administrador"
      ? "/admin/inicio.html"
      : "/docente/inicio.html";

  // B10: un Administrador también puede dar clases, así que entra a la vista
  // docente; la API solo le devuelve sus propias asignaciones.
  if (
    (ruta.includes("/admin/") && usuario?.rol !== "Administrador") ||
    (ruta.includes("/docente/") &&
      usuario?.rol !== "Estandar" &&
      usuario?.rol !== "Administrador")
  ) {
    location.assign(inicioDelRol);
    return null;
  }

  aplicarUsuario(usuario);

  if (usuario?.rol === "Administrador") {
    try {
      await prepararSelectorVista(ruta.includes("/docente/"));
    } catch {
      // Sin el selector la pantalla sigue funcionando.
    }
  }

  try {
    await actualizarContador();
  } catch {
    // Un fallo al contar no debe impedir el resto del marco.
  }

  conectarCierreSesion();
  return usuario;
}

function aplicarUsuario(usuario) {
  const inicial = (usuario?.nombre ?? "").trim().charAt(0);
  const correoUsuario = usuario?.correo ?? "";

  const nombrePanel = document.querySelector(".panel-desplegable-nombre");
  if (nombrePanel) {
    const rol = usuario?.rol === "Administrador" ? "Administrador" : "Docente";
    nombrePanel.textContent = `${usuario?.nombre ?? ""} · ${rol}`;
    nombrePanel.removeAttribute("data-ejemplo");
  }

  const inicialPanel = document.querySelector(
    ".panel-desplegable-cabecera .inicial-usuario",
  );
  if (inicialPanel) {
    inicialPanel.textContent = inicial;
    inicialPanel.removeAttribute("data-ejemplo");
  }

  const correoPanel = document.querySelector(".panel-desplegable-correo");
  if (correoPanel) {
    correoPanel.textContent = correoUsuario;
    correoPanel.removeAttribute("data-ejemplo");
  }

  const contenedor = document.querySelector('[data-js="usuario-actual"]');
  if (!contenedor) {
    return;
  }

  const inicialBarra = contenedor.querySelector(".inicial-usuario");
  if (inicialBarra) {
    inicialBarra.textContent = inicial;
    inicialBarra.removeAttribute("data-ejemplo");
  }

  const correoBarra = contenedor.querySelector(".correo-usuario");
  if (correoBarra) {
    correoBarra.textContent = correoUsuario;
    correoBarra.removeAttribute("data-ejemplo");
  }
}

/**
 * B10: selector «Docente | Administrador» para un Administrador que también da
 * clases. En las pantallas del Administrador solo aparece si tiene asignaciones;
 * en las del docente se añade siempre, para poder volver a la vista de Administrador.
 */
async function prepararSelectorVista(enVistaDocente) {
  if (enVistaDocente) {
    const nombrePanel = document.querySelector(".panel-desplegable-nombre");
    if (!nombrePanel || document.querySelector('[data-js="selector-vista"]')) {
      return;
    }
    const selector = document.createElement("p");
    selector.className = "selector-vista";
    selector.dataset.js = "selector-vista";
    selector.append(
      crearEnlaceVista("../docente/inicio.html", "Docente", true),
      document.createTextNode(" | "),
      crearEnlaceVista("../admin/inicio.html", "Administrador", false),
    );
    nombrePanel.after(selector);
    return;
  }

  const selector = document.querySelector('[data-js="selector-vista"]');
  if (!selector) {
    return;
  }
  const asignaciones = await pedir("GET", "/api/docente/asignaciones");
  if (Array.isArray(asignaciones) && asignaciones.length > 0) {
    selector.querySelectorAll("a").forEach((enlace) => {
      if (enlace.getAttribute("href") === "inicio.html") {
        enlace.setAttribute("aria-current", "page");
      }
    });
    selector.hidden = false;
  }
}

function crearEnlaceVista(href, texto, actual) {
  const enlace = document.createElement("a");
  enlace.href = href;
  enlace.textContent = texto;
  if (actual) {
    enlace.setAttribute("aria-current", "page");
  }
  return enlace;
}

export async function actualizarContador() {
  const notificaciones = await pedir("GET", "/api/notificaciones");
  const sinLeer = Array.isArray(notificaciones)
    ? notificaciones.filter(
        (notificacion) => notificacion?.leida === false,
      ).length
    : 0;

  const enlace = document.querySelector('[data-js="contador-notificaciones"]');
  if (!enlace) {
    return;
  }

  const span = enlace.querySelector(".contador-notificaciones");
  if (span) {
    span.textContent = String(sinLeer);
    span.hidden = sinLeer === 0;
  }

  enlace.setAttribute("aria-label", `Notificaciones (${sinLeer} sin leer)`);
}

function conectarCierreSesion() {
  const enlace = document.querySelector('[data-js="cerrar-sesion"]');
  if (!enlace) {
    return;
  }

  enlace.addEventListener("click", async (evento) => {
    evento.preventDefault();

    try {
      await pedir("POST", "/api/cuentas/logout");
    } catch {
      // Aun si la API falla, la sesión local se cierra igual.
    }

    borrarSesion();
    location.assign("/index.html");
  });
}

/** Los bloques siguientes pueden reutilizar el usuario sin volver a pedirlo. */
export const usuarioActual = iniciarMarco();
