import { pedir } from "./api.js";
import { fechaSinHora } from "./fechas.js";
import { usuarioActual } from "./marco.js";
import { limpiar, mostrarMensaje, quitarEjemplo, tomarMolde } from "./ui.js";

const MESES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

const usuario = await usuarioActual;
if (usuario) {
  await iniciarCalendario();
}

async function iniciarCalendario() {
  const principal = document.querySelector("main.contenido-app");
  const mensajePagina = document.querySelector('[data-js="mensaje-pagina"]');
  const navegacion = document.querySelector('[data-js="navegacion-mes"]');
  const nombreMes = navegacion?.querySelector(".mes-nombre");
  const anioMes = navegacion?.querySelector(".mes-anio");
  const [anterior, siguiente] = navegacion?.querySelectorAll("a") ?? [];
  const cuadricula = document.querySelector('[data-js="calendario-mes"]');
  const avisoFeriados = document.querySelector('[data-js="aviso-feriados"]');
  const listaEventosMes = document.querySelector('[data-js="eventos-mes"]');
  const listaAnios = document.querySelector('[data-js="lista-anios-escolares"]');
  const formularioAnio = document.querySelector('[data-js="form-crear-anio"]');
  const ventanaBorrar = document.querySelector("#ventana-borrar-evento");
  const ventanaActivar = document.querySelector("#ventana-activar-anio");

  if (!principal || !cuadricula) {
    return;
  }

  // Moldes de la maqueta: se toman una vez y se borran los ejemplos.
  const moldeDia = tomarMolde(cuadricula, "a.dia-celda");
  const moldeVacio = tomarMolde(cuadricula, "span.dia-celda");
  const moldeEventoMes = tomarMolde(listaEventosMes, "li");
  const moldesAnio = [...(listaAnios?.querySelectorAll("li") ?? [])].map((li) =>
    li.cloneNode(true),
  );
  listaAnios?.replaceChildren();

  // Una sola ventana «Crear evento» compartida por todos los días (ids únicos).
  const moldeVentanaEvento = tomarMolde(principal, ".ventana-modal.ventana-evento");
  const ventanaEvento = prepararVentanaEvento(moldeVentanaEvento);
  if (ventanaEvento) {
    (ventanaBorrar ?? principal.lastElementChild)?.before(ventanaEvento);
  }

  let anios = [];
  let activo = null;
  let eventos = [];
  let feriados = new Map();
  let mesVisible = null; // { anio, mes } con mes de 0 a 11
  let fechaElegida = "";
  let eventoAborrar = null;
  let anioAActivar = null;

  function textoFecha(anio, mes, dia) {
    return `${anio}-${String(mes + 1).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
  }

  function dentroDelAnioActivo(fecha) {
    // Comparación de textos aaaa-mm-dd: no pasa por Date ni por zonas horarias.
    return Boolean(
      activo && fecha >= activo.fechaInicio && fecha <= activo.fechaFin,
    );
  }

  function pintarMes() {
    if (!mesVisible) {
      return;
    }
    const { anio, mes } = mesVisible;

    if (nombreMes) {
      nombreMes.textContent = MESES[mes];
      nombreMes.removeAttribute("data-ejemplo");
    }
    if (anioMes) {
      anioMes.textContent = String(anio);
      anioMes.removeAttribute("data-ejemplo");
    }

    cuadricula.replaceChildren();
    const diasDelMes = new Date(anio, mes + 1, 0).getDate();
    let celdas = 0;
    let primero = true;

    for (let dia = 1; dia <= diasDelMes; dia += 1) {
      const diaSemana = new Date(anio, mes, dia).getDay(); // 0 domingo … 6 sábado
      if (diaSemana === 0 || diaSemana === 6) {
        continue;
      }

      if (primero) {
        // Huecos antes del primer día lectivo para que caiga en su columna.
        for (let hueco = 1; hueco < diaSemana; hueco += 1) {
          cuadricula.append(crearVacio());
          celdas += 1;
        }
        primero = false;
      }

      cuadricula.append(crearDia(textoFecha(anio, mes, dia), dia));
      celdas += 1;
    }

    while (celdas % 5 !== 0) {
      cuadricula.append(crearVacio());
      celdas += 1;
    }

    pintarEventosDelMes();
  }

  function crearVacio() {
    const vacio = moldeVacio ? moldeVacio.cloneNode(true) : document.createElement("span");
    vacio.className = "dia-celda";
    vacio.replaceChildren();
    return vacio;
  }

  function crearDia(fecha, dia) {
    const activa = dentroDelAnioActivo(fecha);
    let celda;

    if (activa) {
      celda = moldeDia ? moldeDia.cloneNode(true) : document.createElement("a");
      quitarEjemplo(celda);
      celda.id = `dia-${fecha}`;
      celda.href = "#ventana-evento";
      celda.addEventListener("click", () => elegirFecha(fecha));
    } else {
      // Fuera del año escolar activo no se crean eventos (la API lo rechazaría).
      celda = document.createElement("span");
      celda.className = "dia-celda";
    }

    celda.replaceChildren();
    const numero = document.createElement("span");
    numero.className = "dia-numero";
    numero.textContent = String(dia).padStart(2, "0");
    celda.append(numero);

    const feriado = feriados.get(fecha);
    if (feriado) {
      const nombre = document.createElement("span");
      nombre.className = "dia-feriado";
      nombre.textContent = feriado;
      celda.append(nombre);
    }

    for (const evento of eventos.filter((item) => item?.fecha === fecha)) {
      const detalle = document.createElement("span");
      detalle.className = "dia-detalle";
      detalle.textContent = evento?.descripcion ?? "";
      celda.append(detalle);
    }

    return celda;
  }

  function pintarEventosDelMes() {
    if (!listaEventosMes || !mesVisible) {
      return;
    }
    listaEventosMes.replaceChildren();
    const prefijo = `${mesVisible.anio}-${String(mesVisible.mes + 1).padStart(2, "0")}-`;

    for (const evento of eventos.filter((item) => String(item?.fecha ?? "").startsWith(prefijo))) {
      const fila = moldeEventoMes ? moldeEventoMes.cloneNode(true) : document.createElement("li");
      quitarEjemplo(fila);

      const texto = fila.querySelector("span") ?? fila;
      texto.textContent = `${fechaSinHora(evento?.fecha)} · ${evento?.descripcion ?? ""}`;

      const borrar = fila.querySelector('[data-js="borrar-evento"]');
      if (borrar) {
        borrar.id = `borrar-evento-${evento?.id}`;
        borrar.href = "#ventana-borrar-evento";
        borrar.addEventListener("click", () => {
          eventoAborrar = evento;
          limpiar(ventanaBorrar?.querySelector('[data-js="mensaje-borrar"]'));
          const nombre = ventanaBorrar?.querySelector(".ventana-modal-contenido p span");
          if (nombre) {
            nombre.textContent = evento?.descripcion ?? "";
            nombre.removeAttribute("data-ejemplo");
          }
        });
      }

      listaEventosMes.append(fila);
    }
  }

  function elegirFecha(fecha) {
    fechaElegida = fecha;
    if (!ventanaEvento) {
      return;
    }
    const esquina = ventanaEvento.querySelector(".ventana-modal-esquina");
    if (esquina) {
      esquina.textContent = fechaSinHora(fecha);
    }
    const texto = ventanaEvento.querySelector("textarea");
    if (texto) {
      texto.value = "";
    }
    limpiar(ventanaEvento.querySelector('[data-js="mensaje-evento"]'));
  }

  function pintarAnios() {
    if (!listaAnios) {
      return;
    }
    listaAnios.replaceChildren();
    const [moldeActivo, moldeInactivo] = moldesAnio;

    for (const anio of anios) {
      const molde = anio?.esActivo ? moldeActivo : moldeInactivo ?? moldeActivo;
      const fila = molde ? molde.cloneNode(true) : document.createElement("li");
      quitarEjemplo(fila);

      const nombre = fila.querySelector("span");
      if (nombre) {
        nombre.textContent =
          `${anio?.nombre ?? ""} (${fechaSinHora(anio?.fechaInicio)} – ${fechaSinHora(anio?.fechaFin)})`;
      }

      const activar = fila.querySelector('[data-js="activar-anio-escolar"]');
      if (activar) {
        activar.id = `activar-anio-escolar-${anio?.id}`;
        activar.href = "#ventana-activar-anio";
        activar.addEventListener("click", () => {
          anioAActivar = anio;
          limpiar(ventanaActivar?.querySelector('[data-js="mensaje-activar"]'));
          const texto = ventanaActivar?.querySelector(".ventana-modal-contenido p span");
          if (texto) {
            texto.textContent = anio?.nombre ?? "";
            texto.removeAttribute("data-ejemplo");
          }
        });
      }

      listaAnios.append(fila);
    }
  }

  async function cargarEventosYFeriados() {
    eventos = [];
    feriados = new Map();
    if (avisoFeriados) {
      avisoFeriados.hidden = true;
    }
    if (!activo) {
      return;
    }

    try {
      const lista = await pedir("GET", `/api/eventos?anioEscolarId=${activo.id}`);
      eventos = Array.isArray(lista) ? lista : [];
    } catch (error) {
      mostrarMensaje(mensajePagina, error.message, "error");
    }

    try {
      const dias = await pedir("GET", `/api/anios-escolares/${activo.id}/dias-lectivos`);
      for (const feriado of dias?.feriadosDescontados ?? []) {
        feriados.set(feriado?.fecha, feriado?.nombre ?? "Feriado");
      }
    } catch (error) {
      // Sin clave de Calendarific la API responde 503: el calendario sigue con los eventos.
      if (avisoFeriados) {
        avisoFeriados.textContent = `Feriados no disponibles: ${error.message}`;
        avisoFeriados.hidden = false;
      }
    }
  }

  async function cargarTodo() {
    limpiar(mensajePagina);
    try {
      const lista = await pedir("GET", "/api/anios-escolares");
      anios = Array.isArray(lista) ? lista : [];
    } catch (error) {
      anios = [];
      mostrarMensaje(mensajePagina, error.message, "error");
    }

    activo = anios.find((anio) => anio?.esActivo === true) ?? null;
    pintarAnios();

    if (!activo) {
      mostrarMensaje(mensajePagina, "No hay un año escolar activo.", "error");
    }

    if (!mesVisible) {
      const hoy = new Date();
      const textoHoy = textoFecha(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
      if (activo && !dentroDelAnioActivo(textoHoy)) {
        const [anio, mes] = activo.fechaInicio.split("-").map(Number);
        mesVisible = { anio, mes: mes - 1 };
      } else {
        mesVisible = { anio: hoy.getFullYear(), mes: hoy.getMonth() };
      }
    }

    await cargarEventosYFeriados();
    pintarMes();
  }

  function moverMes(desplazamiento) {
    if (!mesVisible) {
      return;
    }
    const fecha = new Date(mesVisible.anio, mesVisible.mes + desplazamiento, 1);
    mesVisible = { anio: fecha.getFullYear(), mes: fecha.getMonth() };
    pintarMes();
  }

  anterior?.addEventListener("click", (evento) => {
    evento.preventDefault();
    moverMes(-1);
  });
  siguiente?.addEventListener("click", (evento) => {
    evento.preventDefault();
    moverMes(1);
  });

  // Crear evento en la fecha elegida.
  const formularioEvento = ventanaEvento?.querySelector("form");
  if (formularioEvento) {
    formularioEvento.noValidate = true;
    formularioEvento.addEventListener("submit", async (evento) => {
      evento.preventDefault();
      const mensaje = ventanaEvento.querySelector('[data-js="mensaje-evento"]');
      limpiar(mensaje);
      try {
        await pedir("POST", "/api/eventos", {
          anioEscolarId: activo?.id ?? 0,
          fecha: fechaElegida,
          descripcion: formularioEvento.elements.descripcion?.value ?? "",
        });
        location.hash = "";
        await cargarEventosYFeriados();
        pintarMes();
        mostrarMensaje(mensajePagina, "Evento creado.", "exito");
      } catch (error) {
        mostrarMensaje(mensaje, error.message, "error");
      }
    });
  }

  // Borrar el evento elegido (solo eventos propios; los feriados no se borran).
  ventanaBorrar
    ?.querySelector('[data-js="confirmar-borrar-evento"]')
    ?.addEventListener("click", async (evento) => {
      evento.preventDefault();
      const mensaje = ventanaBorrar.querySelector('[data-js="mensaje-borrar"]');
      limpiar(mensaje);
      if (!eventoAborrar) {
        return;
      }
      try {
        await pedir("DELETE", `/api/eventos/${eventoAborrar.id}`);
        eventoAborrar = null;
        location.hash = "";
        await cargarEventosYFeriados();
        pintarMes();
        mostrarMensaje(mensajePagina, "Evento borrado.", "exito");
      } catch (error) {
        mostrarMensaje(mensaje, error.message, "error");
      }
    });

  // Crear año escolar (nace inactivo).
  if (formularioAnio) {
    formularioAnio.noValidate = true;
    formularioAnio.addEventListener("submit", async (evento) => {
      evento.preventDefault();
      const mensaje = formularioAnio.querySelector('[data-js="mensaje-anio"]');
      limpiar(mensaje);
      const { nombre, fechaInicio, fechaFin } = formularioAnio.elements;
      if (!fechaInicio?.value || !fechaFin?.value) {
        mostrarMensaje(mensaje, "Elige la fecha de inicio y la de fin.", "error");
        return;
      }
      try {
        await pedir("POST", "/api/anios-escolares", {
          nombre: nombre?.value ?? "",
          fechaInicio: fechaInicio.value,
          fechaFin: fechaFin.value,
        });
        formularioAnio.reset();
        location.hash = "";
        await cargarTodo();
        mostrarMensaje(mensajePagina, "Año escolar creado.", "exito");
      } catch (error) {
        mostrarMensaje(mensaje, error.message, "error");
      }
    });
  }

  // Activar otro año escolar: cambia el año de todo el sistema.
  ventanaActivar
    ?.querySelector('[data-js="confirmar-activar-anio"]')
    ?.addEventListener("click", async (evento) => {
      evento.preventDefault();
      const mensaje = ventanaActivar.querySelector('[data-js="mensaje-activar"]');
      limpiar(mensaje);
      if (!anioAActivar) {
        return;
      }
      try {
        await pedir("POST", `/api/anios-escolares/${anioAActivar.id}/activar`);
        anioAActivar = null;
        location.hash = "";
        mesVisible = null;
        await cargarTodo();
        mostrarMensaje(mensajePagina, "Año escolar activado.", "exito");
      } catch (error) {
        mostrarMensaje(mensaje, error.message, "error");
      }
    });

  await cargarTodo();
}

/** Convierte la primera ventana de evento de la maqueta en la ventana compartida. */
function prepararVentanaEvento(molde) {
  if (!molde) {
    return null;
  }
  const ventana = molde.cloneNode(true);
  quitarEjemplo(ventana);
  ventana.id = "ventana-evento";

  const caja = ventana.querySelector(".ventana-modal-caja");
  caja?.setAttribute("aria-labelledby", "titulo-ventana-evento");
  const titulo = ventana.querySelector(".ventana-modal-titulo");
  if (titulo) {
    titulo.id = "titulo-ventana-evento";
  }

  const formulario = ventana.querySelector("form");
  if (formulario) {
    formulario.id = "form-crear-evento";
  }
  const etiqueta = ventana.querySelector("label");
  const texto = ventana.querySelector("textarea");
  if (texto) {
    texto.id = "evento-texto";
    etiqueta?.setAttribute("for", "evento-texto");
  }
  const guardar = ventana.querySelector('[data-js="guardar-evento"]');
  if (guardar) {
    guardar.id = "guardar-evento";
    guardar.setAttribute("form", "form-crear-evento");
  }
  return ventana;
}
