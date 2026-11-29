import { pedir } from "./api.js";
import { fechaHoraLocal } from "./fechas.js";
import { usuarioActual } from "./marco.js";
import { limpiar, mostrarMensaje, quitarEjemplo, tomarMolde } from "./ui.js";

// RF-NOT: la pantalla solo muestra la cola; el cuerpo del correo no llega a la API.
const ESTADOS = {
  Pendiente: "estado-pendiente",
  Enviando: "estado-pendiente",
  Enviado: "estado-activo",
  Fallido: "estado-rechazado",
};

const usuario = await usuarioActual;
if (usuario) {
  await iniciarCorreos();
}

async function iniciarCorreos() {
  const formulario = document.querySelector('[data-js="filtros-correos"]');
  const estado = document.querySelector("#correos-estado");
  const tbody = document.querySelector('[data-js="tabla-correos"] tbody');
  const mensajePagina = document.querySelector('[data-js="mensaje-pagina"]');
  const mensajeVacio = document.querySelector('[data-js="mensaje-sin-correos"]');

  if (!tbody) {
    return;
  }

  const molde = tomarMolde(tbody, "tr");

  async function consultar() {
    limpiar(mensajePagina);
    if (mensajeVacio) {
      mensajeVacio.hidden = true;
    }

    const valor = estado?.value ?? "";
    const ruta = valor
      ? `/api/correos?estado=${encodeURIComponent(valor)}`
      : "/api/correos";

    try {
      const correos = await pedir("GET", ruta);
      tbody.replaceChildren();
      const lista = Array.isArray(correos) ? correos : [];

      if (lista.length === 0) {
        if (mensajeVacio) {
          mensajeVacio.hidden = false;
        }
        return;
      }

      for (const correo of lista) {
        tbody.append(crearFila(correo, molde));
      }
    } catch (error) {
      tbody.replaceChildren();
      mostrarMensaje(mensajePagina, error.message, "error");
    }
  }

  formulario?.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    await consultar();
  });

  await consultar();
}

function crearFila(correo, molde) {
  const fila = molde ? molde.cloneNode(true) : document.createElement("tr");
  quitarEjemplo(fila);

  const celdas = fila.querySelectorAll("td");
  const textos = [
    String(correo?.id ?? ""),
    correo?.destinatario ?? "",
    correo?.asunto ?? "",
    null,
    String(correo?.intentos ?? ""),
    correo?.ultimoError ?? "",
    fechaHoraLocal(correo?.fechaUltimoIntento),
  ];

  textos.forEach((texto, indice) => {
    if (texto !== null && celdas[indice]) {
      celdas[indice].textContent = texto;
    }
  });

  const etiqueta = celdas[3]?.querySelector(".etiqueta-estado");
  if (etiqueta) {
    const valor = String(correo?.estado ?? "");
    etiqueta.textContent = valor;
    etiqueta.className = `etiqueta-estado ${ESTADOS[valor] ?? "estado-inactivo"}`;
  }

  return fila;
}
