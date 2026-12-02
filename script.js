
/* ==================================================
   UNIVERSIDAD MOTOLINÍA DEL PEDREGAL
   PORTAL DE CONSULTA DE CONVENIOS
   ARCHIVO: script.js
   ================================================== */

"use strict";


/* ==================================================
   1. CONFIGURACIÓN GENERAL
   ================================================== */

const CONFIG = {

    archivoConvenios: "./data/convenios.json",

    diasAlerta: 30,

    conveniosPorPagina: 9,

    idioma: "es-MX"

};


/* ==================================================
   2. VARIABLES GLOBALES
   ================================================== */

let convenios = [];

let conveniosFiltrados = [];

let paginaActual = 1;

let vistaActual = "tarjetas";

let convenioSeleccionado = null;


/* ==================================================
   3. CATEGORÍAS
   ================================================== */

const CATEGORIAS = {

    academicos: "Académicos",

    beneficios: "Beneficios",

    empresarial: "Empresarial",

    intercambio: "Académico / Intercambio",

    "bolsa-trabajo": "Bolsa de trabajo",

    "practicas-profesionales": "Prácticas profesionales",

    "servicio-social": "Servicio social"

};


/* ==================================================
   4. ESTADOS DE LOS CONVENIOS
   ================================================== */

const ESTADOS = {

    vigente: {

        nombre: "Vigente",

        icono: "fa-circle-check"

    },

    "por-vencer": {

        nombre: "Próximo a vencer",

        icono: "fa-clock"

    },

    vencido: {

        nombre: "Vencido",

        icono: "fa-calendar-xmark"

    },

    pendiente: {

        nombre: "Pendiente de iniciar",

        icono: "fa-calendar-plus"

    },

    "sin-vigencia": {

        nombre: "Vigencia por confirmar",

        icono: "fa-circle-question"

    }

};


/* ==================================================
   5. FUNCIONES AUXILIARES
   ================================================== */

function elemento(id) {

    return document.getElementById(id);

}


function texto(id, valor) {

    const nodo = elemento(id);

    if (nodo) {

        nodo.textContent = valor ?? "";

    }

}


function textoSelector(contenedor, selector, valor) {

    const nodo = contenedor.querySelector(selector);

    if (nodo) {

        nodo.textContent = valor ?? "";

    }

}


function mostrar(id, visible = true) {

    const nodo = elemento(id);

    if (nodo) {

        nodo.hidden = !visible;

    }

}


function normalizarTexto(valor = "") {

    return String(valor)

        .normalize("NFD")

        .replace(/[\u0300-\u036f]/g, "")

        .toLowerCase()

        .trim();

}


function normalizarCategoria(valor = "") {

    const categoria = normalizarTexto(valor)

        .replace(/\s*\/\s*/g, "-")

        .replace(/\s+/g, "-");

    const equivalencias = {

        "academico-intercambio": "intercambio",

        "academico": "academicos",

        "bolsa-de-trabajo": "bolsa-trabajo",

        "practicas": "practicas-profesionales",

        "servicio": "servicio-social"

    };

    return equivalencias[categoria] || categoria;

}


function nombreCategoria(categoria) {

    return CATEGORIAS[normalizarCategoria(categoria)]

        || categoria

        || "Sin categoría";

}


function escaparHTML(valor = "") {

    return String(valor ?? "")

        .replace(/&/g, "&amp;")

        .replace(/</g, "&lt;")

        .replace(/>/g, "&gt;")

        .replace(/"/g, "&quot;")

        .replace(/'/g, "&#039;");

}


function urlSegura(valor) {

    if (!valor) return null;

    try {

        const url = new URL(valor, document.baseURI);

        if (["http:", "https:"].includes(url.protocol)) {

            return url.href;

        }

    } catch (error) {

        return null;

    }

    return null;

}


/* ==================================================
   6. MANEJO DE FECHAS
   ================================================== */

function convertirFecha(valor) {

    if (!valor) return null;

    const coincidencia = String(valor)

        .match(/^(\d{4})-(\d{2})-(\d{2})$/);

    if (!coincidencia) return null;

    const anio = Number(coincidencia[1]);

    const mes = Number(coincidencia[2]);

    const dia = Number(coincidencia[3]);

    const fecha = new Date(anio, mes - 1, dia);

    if (

        fecha.getFullYear() !== anio ||

        fecha.getMonth() !== mes - 1 ||

        fecha.getDate() !== dia

    ) {

        return null;

    }

    return fecha;

}


function fechaActual() {

    const hoy = new Date();

    hoy.setHours(0, 0, 0, 0);

    return hoy;

}


function formatearFecha(valor) {

    const fecha = convertirFecha(valor);

    if (!fecha) {

        return "Por confirmar";

    }

    return fecha.toLocaleDateString(CONFIG.idioma, {

        day: "2-digit",

        month: "long",

        year: "numeric"

    });

}


function diferenciaDias(fechaInicial, fechaFinal) {

    const inicio = Date.UTC(

        fechaInicial.getFullYear(),

        fechaInicial.getMonth(),

        fechaInicial.getDate()

    );

    const fin = Date.UTC(

        fechaFinal.getFullYear(),

        fechaFinal.getMonth(),

        fechaFinal.getDate()

    );

    return Math.round(

        (fin - inicio) / 86400000

    );

}


/* ==================================================
   7. CÁLCULO AUTOMÁTICO DE VIGENCIA
   ================================================== */

function calcularEstado(convenio) {

    const hoy = fechaActual();

    const inicio = convertirFecha(convenio.fechaInicio);

    const vencimiento = convertirFecha(

        convenio.fechaVencimiento

    );

    if (!inicio || !vencimiento || vencimiento < inicio) {

        return "sin-vigencia";

    }

    if (hoy < inicio) {

        return "pendiente";

    }

    if (hoy > vencimiento) {

        return "vencido";

    }

    const dias = diferenciaDias(hoy, vencimiento);

    if (dias <= CONFIG.diasAlerta) {

        return "por-vencer";

    }

    return "vigente";

}


function calcularDiasRestantes(convenio) {

    const vencimiento = convertirFecha(

        convenio.fechaVencimiento

    );

    if (!vencimiento) {

        return null;

    }

    return diferenciaDias(

        fechaActual(),

        vencimiento

    );

}


function calcularProgreso(convenio) {

    const inicio = convertirFecha(convenio.fechaInicio);

    const fin = convertirFecha(convenio.fechaVencimiento);

    const hoy = fechaActual();

    if (!inicio || !fin || fin < inicio) {

        return null;

    }

    if (hoy < inicio) {

        return 0;

    }

    if (hoy >= fin) {

        return 100;

    }

    const total = diferenciaDias(inicio, fin);

    const transcurrido = diferenciaDias(inicio, hoy);

    return Math.max(

        0,

        Math.min(

            100,

            Math.round((transcurrido / total) * 100)

        )

    );

}


function mensajeDias(convenio) {

    const estado = calcularEstado(convenio);

    const dias = calcularDiasRestantes(convenio);

    if (estado === "sin-vigencia") {

        return "Vigencia por confirmar";

    }

    if (estado === "pendiente") {

        const inicio = convertirFecha(convenio.fechaInicio);

        const faltantes = diferenciaDias(

            fechaActual(),

            inicio

        );

        return `Inicia en ${faltantes} días`;

    }

    if (estado === "vencido") {

        return `Venció hace ${Math.abs(dias)} días`;

    }

    if (dias === 0) {

        return "Vence el día de hoy";

    }

    return `${dias} días restantes`;

}


/* ==================================================
   8. CONVENIO DE EJEMPLO
   ==================================================

   Este registro sirve para probar el diseño.

   Los datos definitivos deberán incorporarse en:

   data/convenios.json

   ================================================== */

const CONVENIOS_EJEMPLO = [

    {

        id: "sep-2027",

        folio: "UMP-SEP-2027",

        nombre: "Secretaría de Educación Pública",

        siglas: "SEP",

        categoria: "beneficios",

        logo: "./img/logo-sep.png",

        descripcion:

            "Convenio de colaboración para el otorgamiento de becas y descuentos educativos.",

        fechaDocumento: "",

        fechaInicio: "",

        fechaVencimiento: "",

        publico:

            "Personal beneficiario de la Secretaría de Educación Pública, conforme a las condiciones del convenio.",

        beneficios: [

            {

                porcentaje: "50%",

                titulo: "Primera inscripción",

                descripcion:

                    "Descuento en la primera inscripción de licenciaturas y posgrados."

            },

            {

                porcentaje: "25%",

                titulo: "Beca en colegiaturas",

                descripcion:

                    "Promedio mínimo general de 8.5."

            },

            {

                porcentaje: "20%",

                titulo: "Beca en colegiaturas",

                descripcion:

                    "Promedio general de 8.0 a 8.49."

            },

            {

                porcentaje: "20%",

                titulo: "Educación continua",

                descripcion:

                    "Descuento en programas de extensión universitaria y educación continua."

            }

        ],

        requisitos: [

            "Acreditar la pertenencia a la institución beneficiaria.",

            "Cumplir los requisitos de ingreso correspondientes.",

            "Presentar la documentación solicitada."

        ],

        renovacion: [],

        excepciones:

            "Consultar las condiciones establecidas en el convenio oficial.",

        contacto: {

            responsable: "Vinculación Institucional",

            correo: "",

            telefono: "",

            whatsapp: "",

            sitioWeb: ""

        },

        documento: "",

        nombreDocumento: "Convenio SEP 2027",

        observaciones:

            "Registro demostrativo. Información pendiente de validación con el documento oficial.",

        rvoe: []

    }

];


/* ==================================================
   9. CARGAR BASE DE DATOS JSON
   ================================================== */

async function cargarConvenios() {

    try {

        const respuesta = await fetch(

            CONFIG.archivoConvenios,

            {

                cache: "no-store"

            }

        );

        if (!respuesta.ok) {

            throw new Error(

                "No se encontró el archivo de convenios."

            );

        }

        const datos = await respuesta.json();

        const registros = Array.isArray(datos)

            ? datos

            : datos.convenios;

        if (!Array.isArray(registros)) {

            throw new Error("Formato JSON incorrecto.");

        }

        convenios = registros;

        console.log(

            "Base de datos cargada correctamente."

        );

    } catch (error) {

        console.warn(

            "Se utilizarán los datos de demostración.",

            error

        );

        convenios = [...CONVENIOS_EJEMPLO];

    }

    convenios = convenios

        .filter(convenio => convenio && convenio.nombre)

        .map((convenio, indice) => ({

            ...convenio,

            id: String(convenio.id || `convenio-${indice}`),

            categoria: normalizarCategoria(

                convenio.categoria

            ),

            estado: calcularEstado(convenio)

        }));

}


/* ==================================================
   10. CONTADORES PRINCIPALES
   ================================================== */

function animarContador(id, cantidad) {

    const nodo = elemento(id);

    if (!nodo) return;

    const reducirMovimiento = window.matchMedia(

        "(prefers-reduced-motion: reduce)"

    ).matches;

    if (reducirMovimiento || cantidad === 0) {

        nodo.textContent = cantidad;

        return;

    }

    const duracion = 650;

    const inicio = performance.now();

    function actualizar(tiempo) {

        const progreso = Math.min(

            (tiempo - inicio) / duracion,

            1

        );

        nodo.textContent = Math.round(

            cantidad * progreso

        );

        if (progreso < 1) {

            requestAnimationFrame(actualizar);

        }

    }

    requestAnimationFrame(actualizar);

}


function actualizarEstadisticas() {

    const vigentes = convenios.filter(

        c => c.estado === "vigente"

    ).length;

    const porVencer = convenios.filter(

        c => c.estado === "por-vencer"

    ).length;

    const vencidos = convenios.filter(

        c => c.estado === "vencido"

    ).length;

    const pendientes = convenios.filter(

        c => c.estado === "pendiente"

    ).length;

    const sinVigencia = convenios.filter(

        c => c.estado === "sin-vigencia"

    ).length;

    animarContador(

        "total-convenios",

        convenios.length

    );

    animarContador("total-vigentes", vigentes);

    animarContador("total-por-vencer", porVencer);

    animarContador("total-vencidos", vencidos);

    animarContador("total-pendientes", pendientes);

    animarContador("total-sin-vigencia", sinVigencia);

}


/* ==================================================
   11. CONTADORES POR CATEGORÍA
   ================================================== */

function actualizarCategorias() {

    document.querySelectorAll(

        ".tarjeta-categoria"

    ).forEach(tarjeta => {

        const boton = tarjeta.querySelector(

            ".btn-categoria"

        );

        const categoria = normalizarCategoria(

            tarjeta.dataset.categoria ||

            boton?.dataset.categoria ||

            boton?.dataset.filtro ||

            tarjeta.querySelector("h3")?.textContent ||

            ""

        );

        const cantidad = convenios.filter(

            c => c.categoria === categoria

        ).length;

        const contador = tarjeta.querySelector(

            ".cantidad-categoria"

        );

        if (contador) {

            contador.textContent =

                `${cantidad} ${cantidad === 1

                    ? "convenio"

                    : "convenios"}`;

        }

    });

}


/* ==================================================
   12. BUSCADOR Y FILTROS
   ================================================== */

function aplicarFiltros() {

    const busqueda = normalizarTexto(

        elemento("buscador")?.value || ""

    );

    const categoria = normalizarCategoria(

        elemento("filtro-categoria")?.value || ""

    );

    const estado = elemento(

        "filtro-estado"

    )?.value || "";

    const orden = elemento(

        "ordenar"

    )?.value || "";

    conveniosFiltrados = convenios.filter(convenio => {

        const beneficios = (

            convenio.beneficios || []

        ).map(beneficio =>

            `${beneficio.porcentaje || ""}

             ${beneficio.titulo || ""}

             ${beneficio.descripcion || ""}`

        ).join(" ");

        const contenido = normalizarTexto([

            convenio.nombre,

            convenio.siglas,

            convenio.folio,

            convenio.descripcion,

            nombreCategoria(convenio.categoria),

            beneficios

        ].join(" "));

        const coincideBusqueda =

            contenido.includes(busqueda);

        const coincideCategoria =

            !categoria ||

            ["todos", "todas", "all"].includes(categoria) ||

            convenio.categoria === categoria;

        const coincideEstado =

            !estado ||

            ["todos", "todas", "all"].includes(estado) ||

            convenio.estado === estado;

        return (

            coincideBusqueda &&

            coincideCategoria &&

            coincideEstado

        );

    });

    ordenarConvenios(orden);

    paginaActual = 1;

    renderizarConvenios();

    actualizarCategoriaActiva(categoria);

}


/* ==================================================
   13. ORDENAMIENTO
   ================================================== */

function ordenarConvenios(orden) {

    function compararFechas(a, b, descendente = false) {

        const fechaA = convertirFecha(

            a.fechaVencimiento

        );

        const fechaB = convertirFecha(

            b.fechaVencimiento

        );

        if (!fechaA && !fechaB) return 0;

        if (!fechaA) return 1;

        if (!fechaB) return -1;

        return descendente

            ? fechaB - fechaA

            : fechaA - fechaB;

    }

    switch (orden) {

        case "nombre-asc":

        case "az":

        case "a-z":

            conveniosFiltrados.sort((a, b) =>

                a.nombre.localeCompare(b.nombre, "es")

            );

            break;

        case "nombre-desc":

        case "za":

        case "z-a":

            conveniosFiltrados.sort((a, b) =>

                b.nombre.localeCompare(a.nombre, "es")

            );

            break;

        case "vencimiento":

        case "vencimiento-asc":

        case "proximos-vencer":

            conveniosFiltrados.sort((a, b) =>

                compararFechas(a, b)

            );

            break;

        case "vencimiento-desc":

            conveniosFiltrados.sort((a, b) =>

                compararFechas(a, b, true)

            );

            break;

        case "recientes":

        case "fecha-desc":

            conveniosFiltrados.sort((a, b) => {

                const fechaA = convertirFecha(

                    a.fechaDocumento || a.fechaInicio

                );

                const fechaB = convertirFecha(

                    b.fechaDocumento || b.fechaInicio

                );

                return (fechaB?.getTime() || 0) -

                    (fechaA?.getTime() || 0);

            });

            break;

        default:

            conveniosFiltrados.sort((a, b) =>

                a.nombre.localeCompare(b.nombre, "es")

            );

    }

}


/* ==================================================
   14. LIMPIAR FILTROS
   ================================================== */

function limpiarFiltros() {

    const buscador = elemento("buscador");

    const categoria = elemento("filtro-categoria");

    const estado = elemento("filtro-estado");

    const orden = elemento("ordenar");

    if (buscador) buscador.value = "";

    if (categoria) categoria.selectedIndex = 0;

    if (estado) estado.selectedIndex = 0;

    if (orden) orden.selectedIndex = 0;

    aplicarFiltros();

}


function actualizarCategoriaActiva(categoria) {

    document.querySelectorAll(

        ".tarjeta-categoria"

    ).forEach(tarjeta => {

        const boton = tarjeta.querySelector(

            ".btn-categoria"

        );

        const valor = normalizarCategoria(

            tarjeta.dataset.categoria ||

            boton?.dataset.categoria ||

            boton?.dataset.filtro ||

            tarjeta.querySelector("h3")?.textContent ||

            ""

        );

        tarjeta.classList.toggle(

            "activa",

            Boolean(categoria) && valor === categoria

        );

    });

}


/* ==================================================
   15. CONTENEDOR DE CONVENIOS
   ================================================== */

function obtenerContenedorConvenios() {

    return elemento("contenedor-convenios")

        || elemento("lista-convenios")

        || elemento("convenios-grid")

        || document.querySelector(".convenios-grid");

}


/* ==================================================
   16. CREAR TARJETA DE CONVENIO
   ================================================== */

function crearTarjeta(convenio) {

    const tarjeta = document.createElement("article");

    tarjeta.className = "tarjeta-convenio";

    tarjeta.dataset.id = convenio.id;

    const estado = ESTADOS[convenio.estado]

        || ESTADOS["sin-vigencia"];

    const beneficios = (

        convenio.beneficios || []

    ).slice(0, 3);

    const logo = urlSegura(convenio.logo);

    tarjeta.innerHTML = `

        <div class="convenio-imagen">

            <span class="estado-convenio ${convenio.estado}">

                <i class="fa-solid ${estado.icono}"></i>

                ${estado.nombre}

            </span>

            ${logo ? `

                <img

                    class="logo-institucion"

                    src="${escaparHTML(logo)}"

                    alt="${escaparHTML(convenio.nombre)}"

                    loading="lazy"

                >

            ` : `

                <strong class="nombre-convenio">

                    ${escaparHTML(

                        convenio.siglas || convenio.nombre

                    )}

                </strong>

            `}

        </div>

        <div class="convenio-contenido">

            <span class="tipo-convenio">

                ${escaparHTML(

                    nombreCategoria(convenio.categoria)

                )}

            </span>

            <h3 class="nombre-convenio">

                ${escaparHTML(convenio.nombre)}

            </h3>

            <p class="descripcion-convenio">

                ${escaparHTML(convenio.descripcion)}

            </p>

            <div class="beneficios-destacados">${

                beneficios.map(beneficio => `

                    <div class="beneficio-destacado">

                        <span class="beneficio-porcentaje">

                            ${escaparHTML(

                                beneficio.porcentaje

                            )}

                        </span>

                        <span class="beneficio-titulo">

                            ${escaparHTML(beneficio.titulo)}

                        </span>

                    </div>

                `).join("")

            }</div>

            <div class="vigencia-convenio">

                <i class="fa-solid fa-calendar-days"></i>

                <span>

                    Vencimiento:

                    ${formatearFecha(

                        convenio.fechaVencimiento

                    )}

                </span>

            </div>

            <div class="dias-convenio">

                <i class="fa-solid fa-clock"></i>

                <span>

                    ${mensajeDias(convenio)}

                </span>

            </div>

            <button

                type="button"

                class="btn-detalles"

            >

                Ver detalles del convenio

                <i class="fa-solid fa-arrow-right"></i>

            </button>

        </div>

    `;

    tarjeta.querySelector(

        ".btn-detalles"

    ).addEventListener("click", () => {

        abrirConvenio(convenio.id);

    });

    const imagen = tarjeta.querySelector(

        ".logo-institucion"

    );

    if (imagen) {

        imagen.addEventListener("error", () => {

            const reemplazo = document.createElement(

                "strong"

            );

            reemplazo.className = "nombre-convenio";

            reemplazo.textContent =

                convenio.siglas || convenio.nombre;

            imagen.replaceWith(reemplazo);

        });

    }

    return tarjeta;

}


/* ==================================================
   17. MOSTRAR CONVENIOS
   ================================================== */

function renderizarConvenios() {

    const contenedor = obtenerContenedorConvenios();

    if (!contenedor) {

        console.warn(

            "No se encontró el contenedor de convenios."

        );

        return;

    }

    contenedor.replaceChildren();

    const total = conveniosFiltrados.length;

    const totalPaginas = Math.max(

        1,

        Math.ceil(total / CONFIG.conveniosPorPagina)

    );

    paginaActual = Math.min(

        paginaActual,

        totalPaginas

    );

    const inicio =

        (paginaActual - 1) * CONFIG.conveniosPorPagina;

    const fin = inicio + CONFIG.conveniosPorPagina;

    const resultados = conveniosFiltrados.slice(

        inicio,

        fin

    );

    resultados.forEach(convenio => {

        contenedor.appendChild(

            crearTarjeta(convenio)

        );

    });

    texto(

        "contador-resultados",

        total === 0

            ? "No se encontraron convenios"

            : `Mostrando ${inicio + 1}–${Math.min(fin, total)}

               de ${total} convenios`

    );

    const sinResultados = elemento("sin-resultados")

        || document.querySelector(".sin-resultados");

    if (sinResultados) {

        sinResultados.hidden = total !== 0;

    }

    contenedor.hidden = total === 0;

    contenedor.classList.toggle(

        "vista-lista",

        vistaActual === "lista"

    );

    actualizarPaginacion();

}


/* ==================================================
   18. PAGINACIÓN
   ================================================== */

function botonAnterior() {

    return elemento("pagina-anterior")

        || elemento("btn-anterior")

        || elemento("btn-pagina-anterior");

}


function botonSiguiente() {

    return elemento("pagina-siguiente")

        || elemento("btn-siguiente")

        || elemento("btn-pagina-siguiente");

}


function actualizarPaginacion() {

    const totalPaginas = Math.max(

        1,

        Math.ceil(

            conveniosFiltrados.length /

            CONFIG.conveniosPorPagina

        )

    );

    texto(

        "numero-pagina",

        `Página ${paginaActual} de ${totalPaginas}`

    );

    const anterior = botonAnterior();

    const siguiente = botonSiguiente();

    if (anterior) {

        anterior.disabled = paginaActual <= 1;

    }

    if (siguiente) {

        siguiente.disabled = paginaActual >= totalPaginas;

    }

    const paginacion = document.querySelector(

        ".paginacion"

    );

    if (paginacion) {

        paginacion.hidden = totalPaginas <= 1;

    }

}


function cambiarPagina(direccion) {

    const totalPaginas = Math.max(

        1,

        Math.ceil(

            conveniosFiltrados.length /

            CONFIG.conveniosPorPagina

        )

    );

    const nuevaPagina = paginaActual + direccion;

    if (

        nuevaPagina < 1 ||

        nuevaPagina > totalPaginas

    ) return;

    paginaActual = nuevaPagina;

    renderizarConvenios();

    elemento("directorio")?.scrollIntoView({

        behavior: "smooth"

    });

}


/* ==================================================
   19. CAMBIAR VISTA
   ================================================== */

function cambiarVista(vista) {

    vistaActual = vista === "lista"

        ? "lista"

        : "tarjetas";

    const contenedor = obtenerContenedorConvenios();

    if (contenedor) {

        contenedor.classList.toggle(

            "vista-lista",

            vistaActual === "lista"

        );

    }

    document.querySelectorAll(

        ".btn-vista"

    ).forEach(boton => {

        const valor = boton.dataset.vista ||

            (boton.id.includes("lista")

                ? "lista"

                : "tarjetas");

        boton.setAttribute(

            "aria-pressed",

            String(

                vistaActual === "lista"

                    ? valor === "lista"

                    : valor !== "lista"

            )

        );

    });

}


/* ==================================================
   20. ABRIR MODAL DEL CONVENIO
   ================================================== */

function abrirConvenio(id) {

    const convenio = convenios.find(

        c => c.id === String(id)

    );

    if (!convenio) return;

    const modal = elemento("modal-convenio");

    if (!modal) return;

    convenioSeleccionado = convenio;

    const estado = ESTADOS[convenio.estado];

    texto("modal-titulo", convenio.nombre);

    texto("modal-folio", convenio.folio || "");

    texto(

        "modal-categoria",

        nombreCategoria(convenio.categoria)

    );

    texto(

        "modal-descripcion",

        convenio.descripcion

    );

    texto(

        "modal-publico",

        convenio.publico || "Por confirmar"

    );

    texto(

        "modal-observaciones",

        convenio.observaciones || "Sin observaciones."

    );

    const etiquetaEstado = elemento("modal-estado");

    if (etiquetaEstado) {

        etiquetaEstado.className =

            `estado-convenio ${convenio.estado}`;

        etiquetaEstado.innerHTML = `

            <i class="fa-solid ${estado.icono}"></i>

            ${estado.nombre}

        `;

    }

    const logo = elemento("modal-logo");

    if (logo) {

        const direccion = urlSegura(convenio.logo);

        logo.hidden = !direccion;

        if (direccion) {

            logo.src = direccion;

            logo.alt = convenio.nombre;

            logo.onerror = () => {

                logo.hidden = true;

            };

        } else {

            logo.removeAttribute("src");

        }

    }

    cargarBeneficiosModal(convenio);

    cargarRequisitosModal(convenio);

    cargarVigenciaModal(convenio);

    cargarContactoModal(convenio);

    cargarDocumentosModal(convenio);

    cargarRVOE(convenio);

    activarPestana("beneficios");

    if (!modal.open) {

        modal.showModal();

    }

    modal.scrollTop = 0;

}


/* ==================================================
   21. BENEFICIOS DEL MODAL
   ================================================== */

function cargarBeneficiosModal(convenio) {

    const contenedor = elemento("modal-beneficios")

        || document.querySelector(

            ".modal-beneficios-grid"

        );

    if (contenedor) {

        const beneficios = convenio.beneficios || [];

        contenedor.innerHTML = beneficios.length

            ? beneficios.map(beneficio => `

                <div class="modal-beneficio">

                    <div class="modal-beneficio-porcentaje">

                        ${escaparHTML(beneficio.porcentaje)}

                    </div>

                    <div class="modal-beneficio-texto">

                        <h4>

                            ${escaparHTML(beneficio.titulo)}

                        </h4>

                        <p>

                            ${escaparHTML(

                                beneficio.descripcion

                            )}

                        </p>

                    </div>

                </div>

            `).join("")

            : "<p>No hay beneficios registrados.</p>";

    }

    texto(

        "modal-excepciones",

        convenio.excepciones || "Sin excepciones registradas."

    );

}


/* ==================================================
   22. REQUISITOS Y RENOVACIÓN
   ================================================== */

function llenarLista(id, datos, mensaje) {

    const contenedor = elemento(id);

    if (!contenedor) return;

    const lista = Array.isArray(datos)

        ? datos

        : datos ? [datos] : [];

    contenedor.replaceChildren();

    if (!lista.length) {

        contenedor.textContent = mensaje;

        return;

    }

    const esLista = ["UL", "OL"].includes(

        contenedor.tagName

    );

    const destino = esLista

        ? contenedor

        : document.createElement("ul");

    lista.forEach(dato => {

        const li = document.createElement("li");

        li.textContent = typeof dato === "object"

            ? `${dato.titulo || ""}: ${dato.descripcion || dato.valor || ""}`

            : dato;

        destino.appendChild(li);

    });

    if (!esLista) {

        contenedor.appendChild(destino);

    }

}


function cargarRequisitosModal(convenio) {

    llenarLista(

        "modal-requisitos",

        convenio.requisitos,

        "Requisitos pendientes de registrar."

    );

    llenarLista(

        "modal-renovacion",

        convenio.renovacion,

        "Consultar las condiciones de renovación."

    );

    const grid = elemento("modal-renovacion-grid")

        || document.querySelector(".renovacion-grid");

    if (grid) {

        const renovacion = (

            convenio.renovacion || []

        ).filter(item =>

            typeof item === "object" && item.valor

        );

        grid.innerHTML = renovacion.map(item => `

            <div class="renovacion-item">

                <span class="renovacion-valor">

                    ${escaparHTML(item.valor)}

                </span>

                <span class="renovacion-titulo">

                    ${escaparHTML(item.titulo)}

                </span>

            </div>

        `).join("");

        grid.hidden = renovacion.length === 0;

    }

}


/* ==================================================
   23. VIGENCIA DEL MODAL
   ================================================== */

function cargarVigenciaModal(convenio) {

    const estado = ESTADOS[convenio.estado];

    const progreso = calcularProgreso(convenio);

    texto(

        "modal-fecha-documento",

        formatearFecha(convenio.fechaDocumento)

    );

    texto(

        "modal-inicio",

        formatearFecha(convenio.fechaInicio)

    );

    texto(

        "modal-fecha-inicio",

        formatearFecha(convenio.fechaInicio)

    );

    texto(

        "modal-vencimiento",

        formatearFecha(convenio.fechaVencimiento)

    );

    texto(

        "modal-fecha-vencimiento",

        formatearFecha(convenio.fechaVencimiento)

    );

    texto(

        "modal-dias",

        mensajeDias(convenio)

    );

    texto(

        "modal-estado-vigencia",

        estado.nombre

    );

    const estadoVigencia = elemento(

        "modal-estado-vigencia"

    );

    if (estadoVigencia) {

        estadoVigencia.className = convenio.estado;

    }

    texto(

        "porcentaje-vigencia",

        progreso === null ? "—" : `${progreso}%`

    );

    const barra = elemento("barra-vigencia");

    if (barra) {

        barra.max = 100;

        barra.value = progreso ?? 0;

        barra.hidden = progreso === null;

    }

    let mensaje = "";

    switch (convenio.estado) {

        case "vigente":

            mensaje =

                "El convenio se encuentra dentro de su periodo de vigencia.";

            break;

        case "por-vencer":

            mensaje =

                "El convenio está próximo a vencer. Se recomienda revisar su renovación.";

            break;

        case "vencido":

            mensaje =

                "El periodo de vigencia del convenio ha concluido.";

            break;

        case "pendiente":

            mensaje =

                "El periodo de vigencia todavía no comienza.";

            break;

        default:

            mensaje =

                "Las fechas de vigencia están pendientes de confirmación.";

    }

    texto("mensaje-vigencia", mensaje);

}


/* ==================================================
   24. INFORMACIÓN DE CONTACTO
   ================================================== */

function configurarEnlace(nodo, direccion) {

    if (!nodo) return;

    const url = urlSegura(direccion);

    nodo.hidden = !url;

    if (url) {

        nodo.href = url;

        nodo.target = "_blank";

        nodo.rel = "noopener noreferrer";

    } else {

        nodo.removeAttribute("href");

    }

}


function cargarContactoModal(convenio) {

    const contacto = convenio.contacto || {};

    texto(

        "modal-responsable",

        contacto.responsable || "Por confirmar"

    );

    texto(

        "modal-correo",

        contacto.correo || "No registrado"

    );

    texto(

        "modal-telefono",

        contacto.telefono || "No registrado"

    );

    const correo = elemento("modal-correo");

    if (correo?.tagName === "A") {

        if (contacto.correo) {

            correo.href = `mailto:${contacto.correo}`;

        } else {

            correo.removeAttribute("href");

        }

    }

    const whatsapp = String(

        contacto.whatsapp || ""

    ).replace(/\D/g, "");

    const numero = whatsapp.length === 10

        ? `52${whatsapp}`

        : whatsapp;

    const mensaje = encodeURIComponent(

        `Hola, me gustaría recibir información sobre el convenio con ${convenio.nombre}.`

    );

    const enlaceWhatsapp =

        numero.length >= 10 && numero.length <= 15

            ? `https://wa.me/${numero}?text=${mensaje}`

            : null;

    configurarEnlace(

        elemento("modal-whatsapp")

            || document.querySelector(".btn-whatsapp"),

        enlaceWhatsapp

    );

    configurarEnlace(

        elemento("modal-sitio-web")

            || document.querySelector(".btn-sitio-web"),

        contacto.sitioWeb

    );

}


/* ==================================================
   25. DOCUMENTOS PDF
   ================================================== */

function cargarDocumentosModal(convenio) {

    const documento = urlSegura(convenio.documento);

    texto(

        "modal-nombre-documento",

        convenio.nombreDocumento ||

        `Convenio ${convenio.nombre}`

    );

    const boton = elemento("modal-documento")

        || elemento("btn-ver-documento")

        || document.querySelector(".btn-documento");

    configurarEnlace(boton, documento);

    mostrar(

        "documento-no-disponible",

        !documento

    );

}


/* ==================================================
   26. TABLA DE RVOE
   ================================================== */

function cargarRVOE(convenio) {

    const tabla = elemento("tabla-rvoe-body")

        || elemento("modal-rvoe")

        || document.querySelector(".tabla-rvoe tbody");

    const seccion = elemento("seccion-rvoe")

        || document.querySelector(".seccion-rvoe");

    const registros = convenio.rvoe || [];

    if (seccion) {

        seccion.hidden = registros.length === 0;

    }

    if (!tabla) return;

    tabla.innerHTML = registros.map(registro => `

        <tr>

            <td>

                ${escaparHTML(registro.programa)}

            </td>

            <td>

                ${escaparHTML(registro.nivel)}

            </td>

            <td>

                ${escaparHTML(registro.modalidad)}

            </td>

            <td>

                ${escaparHTML(registro.numero)}

            </td>

            <td>

                ${formatearFecha(registro.fecha)}

            </td>

            <td>

                <span class="rvoe-estado ${

                    registro.verificado === true

                        ? "verificado"

                        : ""

                }">

                    ${registro.verificado === true

                        ? "Verificado"

                        : "Por verificar"}

                </span>

            </td>

        </tr>

    `).join("");

}


/* ==================================================
   27. PESTAÑAS DEL MODAL
   ================================================== */

function obtenerNombrePestana(boton) {

    return normalizarTexto(

        boton.dataset.pestana ||

        boton.dataset.tab ||

        boton.dataset.panel ||

        boton.getAttribute("aria-controls") ||

        boton.textContent

    ).replace(/^#?(panel|pestana|tab|modal)-/, "");

}


function activarPestana(nombre) {

    const modal = elemento("modal-convenio");

    if (!modal) return;

    const seleccion = normalizarTexto(nombre);

    const botones = modal.querySelectorAll(

        ".pestana, [role='tab']"

    );

    const paneles = modal.querySelectorAll(

        ".panel-pestana, [role='tabpanel']"

    );

    let panelSeleccionado = null;

    botones.forEach(boton => {

        const valor = obtenerNombrePestana(boton);

        const activo = valor === seleccion;

        boton.classList.toggle("activa", activo);

        boton.setAttribute(

            "aria-selected",

            String(activo)

        );

        if (activo) {

            panelSeleccionado = boton.getAttribute(

                "aria-controls"

            );

        }

    });

    paneles.forEach(panel => {

        const valor = normalizarTexto(

            panel.dataset.panel ||

            panel.dataset.pestana ||

            panel.dataset.tab ||

            panel.id

        ).replace(/^#?(panel|pestana|tab|modal)-/, "");

        const activo =

            panel.id === panelSeleccionado ||

            valor === seleccion;

        panel.hidden = !activo;

        panel.classList.toggle("activo", activo);

        panel.classList.toggle("activa", activo);

    });

}


/* ==================================================
   28. CERRAR VENTANAS EMERGENTES
   ================================================== */

function configurarModales() {

    document.querySelectorAll("dialog").forEach(modal => {

        modal.querySelectorAll(

            ".cerrar-modal, [data-cerrar-modal]"

        ).forEach(boton => {

            boton.addEventListener("click", () => {

                modal.close();

            });

        });

        modal.addEventListener("click", evento => {

            if (evento.target !== modal) return;

            const rect = modal.getBoundingClientRect();

            const fuera =

                evento.clientX < rect.left ||

                evento.clientX > rect.right ||

                evento.clientY < rect.top ||

                evento.clientY > rect.bottom;

            if (fuera) {

                modal.close();

            }

        });

        modal.addEventListener("close", () => {

            if (!document.querySelector("dialog[open]")) {

                document.body.style.overflow = "";

            }

        });

    });

    const modalConvenio = elemento("modal-convenio");

    if (modalConvenio) {

        modalConvenio.querySelectorAll(

            ".pestana, [role='tab']"

        ).forEach(boton => {

            boton.addEventListener("click", () => {

                activarPestana(

                    obtenerNombrePestana(boton)

                );

            });

        });

    }

}


/* ==================================================
   29. MENÚ PARA CELULARES
   ================================================== */

function configurarMenuMovil() {

    const boton = elemento("menu-movil")

        || document.querySelector(".menu-movil");

    const navegacion = elemento("navegacion")

        || document.querySelector(".navegacion");

    if (!boton || !navegacion) return;

    boton.addEventListener("click", () => {

        const abierto = navegacion.classList.toggle(

            "activo"

        );

        boton.setAttribute(

            "aria-expanded",

            String(abierto)

        );

        const icono = boton.querySelector("i");

        if (icono) {

            icono.classList.toggle("fa-bars", !abierto);

            icono.classList.toggle("fa-xmark", abierto);

        }

    });

    navegacion.querySelectorAll("a").forEach(enlace => {

        enlace.addEventListener("click", () => {

            navegacion.classList.remove("activo");

            boton.setAttribute("aria-expanded", "false");

            const icono = boton.querySelector("i");

            if (icono) {

                icono.classList.add("fa-bars");

                icono.classList.remove("fa-xmark");

            }

        });

    });

}


/* ==================================================
   30. BOTÓN REGRESAR ARRIBA
   ================================================== */

function configurarVolverArriba() {

    const boton = elemento("volver-arriba")

        || document.querySelector(".volver-arriba");

    if (!boton) return;

    function actualizar() {

        boton.classList.toggle(

            "visible",

            window.scrollY > 450

        );

    }

    window.addEventListener(

        "scroll",

        actualizar,

        { passive: true }

    );

    boton.addEventListener("click", () => {

        window.scrollTo({

            top: 0,

            behavior: "smooth"

        });

    });

    actualizar();

}


/* ==================================================
   31. MÓDULO DE ADMINISTRACIÓN
   ================================================== */

function configurarAdministracion() {

    const boton = elemento("btn-administracion")

        || document.querySelector(".btn-administracion");

    const modal = elemento("modal-administracion")

        || document.querySelector(".modal-administracion");

    if (!boton || !modal) return;

    boton.addEventListener("click", evento => {

        evento.preventDefault();

        if (!modal.open) {

            modal.showModal();

        }

    });

}


/* ==================================================
   32. EVENTOS DEL BUSCADOR Y FILTROS
   ================================================== */

function configurarFiltros() {

    elemento("buscador")?.addEventListener(

        "input",

        aplicarFiltros

    );

    elemento("filtro-categoria")?.addEventListener(

        "change",

        aplicarFiltros

    );

    elemento("filtro-estado")?.addEventListener(

        "change",

        aplicarFiltros

    );

    elemento("ordenar")?.addEventListener(

        "change",

        aplicarFiltros

    );

    const limpiar = elemento("limpiar-filtros")

        || elemento("btn-limpiar")

        || document.querySelector(".btn-limpiar");

    limpiar?.addEventListener(

        "click",

        limpiarFiltros

    );

    document.querySelectorAll(

        ".btn-categoria"

    ).forEach(boton => {

        boton.addEventListener("click", evento => {

            evento.preventDefault();

            const tarjeta = boton.closest(

                ".tarjeta-categoria"

            );

            const categoria = normalizarCategoria(

                boton.dataset.categoria ||

                boton.dataset.filtro ||

                tarjeta?.dataset.categoria ||

                tarjeta?.querySelector("h3")?.textContent ||

                ""

            );

            const selector = elemento("filtro-categoria");

            if (selector) {

                const opcion = Array.from(

                    selector.options

                ).find(opcion =>

                    normalizarCategoria(opcion.value)

                        === categoria

                );

                if (opcion) {

                    selector.value = opcion.value;

                }

            }

            aplicarFiltros();

            elemento("directorio")?.scrollIntoView({

                behavior: "smooth"

            });

        });

    });

}


/* ==================================================
   33. EVENTOS DE PAGINACIÓN Y VISTA
   ================================================== */

function configurarControles() {

    botonAnterior()?.addEventListener(

        "click",

        () => cambiarPagina(-1)

    );

    botonSiguiente()?.addEventListener(

        "click",

        () => cambiarPagina(1)

    );

    document.querySelectorAll(

        ".btn-vista"

    ).forEach(boton => {

        boton.addEventListener("click", () => {

            cambiarVista(

                boton.dataset.vista ||

                (boton.id.includes("lista")

                    ? "lista"

                    : "tarjetas")

            );

        });

    });

}


/* ==================================================
   34. AÑO AUTOMÁTICO DEL PIE DE PÁGINA
   ================================================== */

function actualizarAnio() {

    const anio = new Date().getFullYear();

    texto("anio-actual", anio);

    texto("year", anio);

}


/* ==================================================
   35. ACTUALIZAR ESTADOS AUTOMÁTICAMENTE
   ================================================== */

function actualizarVigencias() {

    convenios.forEach(convenio => {

        convenio.estado = calcularEstado(convenio);

    });

    actualizarEstadisticas();

    aplicarFiltros();

    if (

        convenioSeleccionado &&

        elemento("modal-convenio")?.open

    ) {

        abrirConvenio(convenioSeleccionado.id);

    }

}


/* ==================================================
   36. INICIALIZACIÓN DEL PORTAL
   ================================================== */

async function iniciarPortal() {

    console.log(

        "Iniciando Portal de Convenios UMP..."

    );

    configurarMenuMovil();

    configurarVolverArriba();

    configurarModales();

    configurarAdministracion();

    configurarFiltros();

    configurarControles();

    actualizarAnio();

    await cargarConvenios();

    actualizarEstadisticas();

    actualizarCategorias();

    aplicarFiltros();

    cambiarVista("tarjetas");

    setInterval(

        actualizarVigencias,

        60 * 60 * 1000

    );

    console.log(

        "Portal de Convenios UMP listo."

    );

}


/* ==================================================
   37. EJECUTAR AL CARGAR LA PÁGINA
   ================================================== */

if (document.readyState === "loading") {

    document.addEventListener(

        "DOMContentLoaded",

        iniciarPortal

    );

} else {

    iniciarPortal();

}


/* ==================================================
   FIN DEL ARCHIVO JAVASCRIPT

   UNIVERSIDAD MOTOLINÍA DEL PEDREGAL

   VINCULACIÓN INSTITUCIONAL
   ================================================== */
