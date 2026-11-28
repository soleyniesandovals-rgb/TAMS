import { pedir } from "./api.js";
import { usuarioActual } from "./marco.js";
import { limpiar, mostrarMensaje, quitarEjemplo, tomarMolde } from "./ui.js";

const MESES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

const usuario = await usuarioActual;
if (usuario) {
  iniciarReportes();
}

function iniciarReportes() {
  // RF-REP: los dos reportes los calcula la API; la pantalla solo envía el rango.
  conectarReporte({
    formulario: '[data-js="filtros-reporte-solicitudes"]',
    tabla: '[data-js="tabla-reporte-solicitudes"]',
    mensaje: '[data-js="mensaje-reporte-solicitudes"]',
    ruta: "/api/reportes/solicitudes-permiso",
    celdas: (fila) => [
      mesLegible(fila?.mes),
      fila?.estado ?? "",
      String(fila?.cantidad ?? ""),
    ],
  });

  conectarReporte({
    formulario: '[data-js="filtros-reporte-asistencia"]',
    tabla: '[data-js="tabla-reporte-asistencia"]',
    mensaje: '[data-js="mensaje-reporte-asistencia"]',
    ruta: "/api/reportes/asistencia",
    celdas: (fila) => [
      `${fila?.nombre ?? ""} ${fila?.apellido ?? ""}`.trim(),
      fila?.materiaNombre ?? "",
      `${fila?.grado ?? ""} ${fila?.seccion ?? ""}`.trim(),
      String(fila?.presentes ?? ""),
      String(fila?.ausencias ?? ""),
      String(fila?.tardanzas ?? ""),
      String(fila?.excusas ?? ""),
      numero(fila?.porcentajeAsistencia),
    ],
  });
}

function conectarReporte({ formulario, tabla, mensaje, ruta, celdas }) {
  const form = document.querySelector(formulario);
  const tbody = document.querySelector(`${tabla} tbody`);
  const aviso = document.querySelector(mensaje);

  if (!form || !tbody) {
    return;
  }

  const molde = tomarMolde(tbody, "tr");
  form.noValidate = true;

  form.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    limpiar(aviso);
    tbody.replaceChildren();

    const parametros = new URLSearchParams();
    for (const nombre of ["desde", "hasta"]) {
      const valor = form.elements[nombre]?.value ?? "";
      if (valor) {
        parametros.set(nombre, valor);
      }
    }
    const consulta = parametros.toString();

    try {
      const filas = await pedir("GET", consulta ? `${ruta}?${consulta}` : ruta);
      const lista = Array.isArray(filas) ? filas : [];

      if (lista.length === 0) {
        mostrarMensaje(aviso, "No hay datos en ese rango.");
        return;
      }

      for (const dato of lista) {
        const fila = molde ? molde.cloneNode(true) : document.createElement("tr");
        quitarEjemplo(fila);
        const tds = fila.querySelectorAll("td");
        celdas(dato).forEach((texto, indice) => {
          if (tds[indice]) {
            tds[indice].textContent = texto;
          }
        });
        tbody.append(fila);
      }
    } catch (error) {
      mostrarMensaje(aviso, error.message, "error");
    }
  });
}

/** «2026-11» → «Noviembre 2026»; si llega otro formato se muestra tal cual. */
function mesLegible(texto) {
  const [anio, mes] = String(texto ?? "").split("-");
  const nombre = MESES[Number(mes) - 1];
  return anio && nombre ? `${nombre} ${anio}` : String(texto ?? "");
}

function numero(valor) {
  const cifra = Number(valor);
  return valor === null || valor === undefined || Number.isNaN(cifra)
    ? ""
    : cifra.toLocaleString("es-DO", { maximumFractionDigits: 2 });
}
