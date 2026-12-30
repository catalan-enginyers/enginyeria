// =====================================================================
//  LISTADO DE HERRAMIENTAS DE LA WEB
//  Para añadir una herramienta nueva:
//   1. Sube su archivo .html a la carpeta "herramientas".
//   2. Copia uno de los bloques { ... } de abajo y cambia sus datos.
//   3. Añade su ficha en "comun/versiones.js" (versión 1, revisión 0).
//  icono: nombre de uno de los dibujos de ICONOS (abajo). Si no se indica,
//  la portada muestra un icono genérico.
//  estado: "activa" (se puede abrir), "pruebas" (se puede abrir, con la etiqueta
//  "En pruebas") o "desarrollo" (aparece como próximamente)
// =====================================================================

const TEMATICAS = [
  "Hidráulica",
  "Estructuras",
  "Geotecnia",
  "Firmes y viales",
  "Topografía",
  "Contratación",
  "Utilidades"
];

// Logos de la portada: dibujos SVG de 48 x 48. Los colores se definen en
// index.html (la clase "agua" es el relleno azul; "lleno", el relleno sólido).
const ICONOS = {
  // Sección trapezoidal con lámina de agua
  canal: '<path class="agua" d="M13.5 20h21L29 37H19z"/><path d="M4 12h7l8 25h10l8-25h7"/><path d="M13.5 20h21"/><path class="lleno" d="M20.5 11h7L24 17.5z"/>',
  // Lluvia sobre las laderas y caudal en el cauce
  cuenca: '<path class="agua" d="M4 33l12-17 8 10 6-7 14 14z"/><path d="M4 39c3.3-3 6.7-3 10 0s6.7 3 10 0 6.7-3 10 0 6.7 3 10 0"/><path class="lleno" d="M27 5c2 2.8 3 4.3 3 5.800a3 3 0 0 1-6 0c0-1.5 1-3 3-5.800zM38 8c2 2.8 3 4.3 3 5.800a3 3 0 0 1-6 0c0-1.5 1-3 3-5.800z"/>',
  // Presa con embalse, desagüe y vertido
  presa: '<path class="agua" d="M4 14h15v25H4z"/><path d="M19 9h7l11 30H19z"/><path d="M4 39h40"/><path d="M19 31h15"/><path d="M34 31c4 .5 6.500 3 7.500 7"/><path d="M4 14h15"/>',
  // Viga sobre tres apoyos con carga repartida
  viga: '<path d="M5 8h38M8 8v11M18.7 8v11M29.3 8v11M40 8v11"/><path class="lleno" d="M5.5 15.5h5L8 20zM16.2 15.5h5L18.7 20zM26.8 15.5h5L29.3 20zM37.5 15.5h5L40 20z"/><path class="agua" d="M4 23h40v6H4z"/><path class="agua" d="M9 29l-5 9h10zM24 29l-5 9h10zM39 29l-5 9h10z"/>',
  // Casco de obra sobre una hoja con apartados valorados
  contratista: '<path d="M17 8H9v35h30V8h-8"/><path class="agua" d="M13 20a11 11 0 0 1 22 0z"/><path d="M10.5 20h27M21 10v5M27 10v5"/><path d="M15 28l2 2 4-4M26 28h7M15 36l2 2 4-4M26 36h7"/>',
  // Diagrama de Gantt con vínculo e hito
  gantt: '<path d="M6 6v36h37"/><path class="agua" d="M11 9h14v7H11zM20 20h15v7H20z"/><path d="M25 12.5h4V20M35 23.5h2.5V30"/><path class="lleno" d="M37.5 30l4.5 4.5-4.5 4.5-4.5-4.5z"/>',
  // Genérico (herramientas sin icono propio): calculadora
  generico: '<path d="M11 5h26v38H11z"/><path class="agua" d="M16 10h16v8H16z"/><path d="M17 25h.1M24 25h.1M31 25h.1M17 31h.1M24 31h.1M31 31h.1M17 37h.1M24 37h.1M31 37h.1"/>'
};

const HERRAMIENTAS = [
  {
    titulo: "Cálculo de canales (Manning)",
    descripcion: "Secciones rectangular, trapezoidal y circular. Calcula el caudal a partir del calado o el calado normal a partir del caudal, con croquis, curva de gasto, simulación 3D del flujo e informe imprimible. En castellano y catalán.",
    tematica: "Hidráulica",
    archivo: "herramientas/canal.html",
    icono: "canal",
    estado: "activa"
  },
  {
    titulo: "Caudales de cuenca (Témez)",
    descripcion: "Mapa de Catalunya con red hidrográfica: marca un punto, delimita la cuenca sobre el MDT del ICGC, lee los usos del suelo del SIOSE y calcula los caudales para T = 2 a 500 años con los mapas oficiales de lluvia. Informe técnico imprimible.",
    tematica: "Hidráulica",
    archivo: "herramientas/caudales-temez.html",
    icono: "cuenca",
    estado: "activa"
  },
  {
    titulo: "Descarga y vertido de presas",
    descripcion: "Caudal por cada desagüe de fondo, desagüe intermedio y vano de aliviadero según el nivel del embalse. Siete tipos de presa, pilas y contracciones, conducciones que se activan y desactivan, croquis de planta y sección, modelo 3D, curva de desagüe e informe imprimible.",
    tematica: "Hidráulica",
    archivo: "herramientas/descarga-presas.html",
    icono: "presa",
    estado: "activa"
  },
  {
    titulo: "Vigas continuas de acero",
    descripcion: "Hasta 5 apoyos, voladizos en los extremos y perfil distinto en cada tramo. Envolventes con alternancia de sobrecargas, comprobaciones de resistencia y flecha, e informe imprimible.",
    tematica: "Estructuras",
    archivo: "herramientas/viga-continua.html",
    icono: "viga",
    estado: "activa"
  },
  {
    titulo: "Clasificación del contratista",
    descripcion: "Contratos de obras (LCSP y RGLCAP): introduce el plazo y el importe de cada parte con su subgrupo y obtén los subgrupos exigibles (> 20 %) y su categoría, con gráficos y texto para el pliego. En castellano y catalán.",
    tematica: "Contratación",
    archivo: "herramientas/clasificacion-contratista.html",
    icono: "contratista",
    estado: "activa"
  },
  {
    titulo: "Planning de redacción",
    descripcion: "Planifica la redacción de un proyecto o documento por capítulos y trabajos, con vínculos, hitos, plazos contractuales y camino crítico. Gantt interactivo que se exporta a Excel, PDF y HTML.",
    tematica: "Utilidades",
    archivo: "herramientas/planning-redaccion.html",
    icono: "gantt",
    estado: "activa"
  }
];
