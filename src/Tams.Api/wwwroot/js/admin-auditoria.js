import { pedir } from "./api.js";
import { fechaHoraLocal } from "./fechas.js";
import { usuarioActual } from "./marco.js";
import { limpiar, mostrarMensaje, quitarEjemplo, tomarMolde } from "./ui.js";

// RF-AUD: solo lectura; los nombres técnicos se traducen solo para mostrarlos.
const ACCIONES = {
  AprobarSolicitud: "Aprobación de permiso",
  RechazarSolicitud: "Rechazo de permiso",
  SubirDocumento: "Subida de documento",
  EliminarDocumento: "Eliminación de documento",
  CambiarRol: "Cambio de rol",
  DesactivarUsuario: "Desactivación de usuario",
  ReactivarUsuario: "Reactivación de usuario",
  RestablecerContrasena: "Restablecimiento de contraseña",
  RecuperarContrasena: "Recuperación de contraseña",
  CambiarContrasena: "Cambio de contraseña",
};

const ENTIDADES = {
  Usuario: "Usuario",
  SolicitudPermiso: "Solicitud de permiso",
  Documento: "Documento",
};

const usuario = await usuarioActual;
if (usuario) {
  await iniciarAuditoria();
}

async function iniciarAuditoria() {
  const formulario = document.querySelector('[data-js="filtros-auditoria"]');
  const selectorUsuario = document.querySelector("#auditoria-usuario");
  const selectorEntidad = document.querySelector("#auditoria-entidad");
  const tbody = document.querySelector('[data-js="tabla-auditoria"] tbody');
  const mensajePagina = document.querySelector('[data-js="mensaje-pagina"]');
  const mensajeVacio = document.querySelector('[data-js="mensaje-sin-registros"]');

  if (!formulario || !tbody) {
    return;
  }

  const molde = tomarMolde(tbody, "tr");
  let cuentas = [];

  try {
    cuentas = await pedir("GET", "/api/cuentas");
  } catch {
    // Sin la lista de cuentas se muestra «Usuario N»; la consulta sigue funcionando.
    cuentas = [];
  }

  llenarOpciones(
    selectorUsuario,
    "Todos los usuarios",
    (Array.isArray(cuentas) ? cuentas : []).map((cuenta) => [
      String(cuenta?.id ?? ""),
      cuenta?.correo ?? `Usuario ${cuenta?.id}`,
    ]),
  );
  llenarOpciones(selectorEntidad, "Todas las entidades", Object.entries(ENTIDADES));

  function correoDe(id) {
    const cuenta = cuentas.find?.((item) => item?.id === id);
    return cuenta?.correo ?? `Usuario ${id}`;
  }

  async function consultar() {
    limpiar(mensajePagina);
    if (mensajeVacio) {
      mensajeVacio.hidden = true;
    }
    tbody.replaceChildren();

    const parametros = new URLSearchParams();
    for (const nombre of ["usuarioId", "entidad", "desde", "hasta"]) {
      const valor = formulario.elements[nombre]?.value ?? "";
      if (valor) {
        parametros.set(nombre, valor);
      }
    }
    const consulta = parametros.toString();

    try {
      const registros = await pedir(
        "GET",
        consulta ? `/api/auditoria?${consulta}` : "/api/auditoria",
      );
      const lista = Array.isArray(registros) ? registros : [];

      if (lista.length === 0) {
        if (mensajeVacio) {
          mensajeVacio.hidden = false;
        }
        return;
      }

      for (const registro of lista) {
        const fila = molde ? molde.cloneNode(true) : document.createElement("tr");
        quitarEjemplo(fila);
        const textos = [
          fechaHoraLocal(registro?.fechaHora),
          correoDe(registro?.usuarioId),
          ACCIONES[registro?.accion] ?? String(registro?.accion ?? ""),
          ENTIDADES[registro?.entidad] ?? String(registro?.entidad ?? ""),
          String(registro?.entidadId ?? ""),
          registro?.valorAnterior ?? "",
          registro?.valorNuevo ?? "",
        ];
        const celdas = fila.querySelectorAll("td");
        textos.forEach((texto, indice) => {
          if (celdas[indice]) {
            celdas[indice].textContent = texto;
          }
        });
        tbody.append(fila);
      }
    } catch (error) {
      mostrarMensaje(mensajePagina, error.message, "error");
    }
  }

  formulario.noValidate = true;
  formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    await consultar();
  });

  await consultar();
}

function llenarOpciones(selector, textoTodos, pares) {
  if (!selector) {
    return;
  }
  const todas = document.createElement("option");
  todas.value = "";
  todas.textContent = textoTodos;
  selector.replaceChildren(todas);
  for (const [valor, texto] of pares) {
    const opcion = document.createElement("option");
    opcion.value = valor;
    opcion.textContent = texto;
    selector.append(opcion);
  }
}
