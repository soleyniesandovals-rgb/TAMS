/**
 * Formato de fechas para las pantallas (RD-11).
 * La API guarda las fechas con hora en UTC; algunas llegan sin la «Z» final
 * (deuda anotada). Si el texto no trae zona horaria se interpreta como UTC
 * antes de pasarlo a la hora local del navegador.
 */

const CON_ZONA = /(Z|[+-]\d{2}:?\d{2})$/i;

function dos(valor) {
  return String(valor).padStart(2, "0");
}

/** Convierte una fecha con hora de la API en Date, tratándola como UTC. */
export function fechaUtc(valor) {
  if (valor === null || valor === undefined || valor === "") {
    return null;
  }
  const texto = String(valor);
  const fecha = new Date(CON_ZONA.test(texto) ? texto : `${texto}Z`);
  return Number.isNaN(fecha.getTime()) ? null : fecha;
}

/** «dd/mm/aaaa HH:MM» en hora local; vacío si no hay fecha. */
export function fechaHoraLocal(valor) {
  const fecha = fechaUtc(valor);
  if (!fecha) {
    return "";
  }
  return (
    `${dos(fecha.getDate())}/${dos(fecha.getMonth() + 1)}/${fecha.getFullYear()} ` +
    `${dos(fecha.getHours())}:${dos(fecha.getMinutes())}`
  );
}

/** «dd/mm/aaaa» a partir de un texto aaaa-mm-dd, sin pasar por Date. */
export function fechaSinHora(texto) {
  const [anio, mes, dia] = String(texto ?? "").split("-");
  return anio && mes && dia ? `${dia}/${mes}/${anio}` : "";
}
