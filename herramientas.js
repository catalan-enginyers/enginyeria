// =====================================================================
//  LISTADO DE HERRAMIENTAS DE LA WEB
//  Para añadir una herramienta nueva:
//   1. Sube su archivo .html a la carpeta "herramientas".
//   2. Copia uno de los bloques { ... } de abajo y cambia sus datos.
//  estado: "activa" (se puede abrir) o "desarrollo" (aparece como próximamente)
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

const HERRAMIENTAS = [
  {
    titulo: "Cálculo de canales (Manning)",
    descripcion: "Secciones rectangular, trapezoidal y circular. Calcula el caudal a partir del calado o el calado normal a partir del caudal, con croquis, curva de gasto e informe imprimible.",
    tematica: "Hidráulica",
    archivo: "herramientas/canal.html",
    estado: "activa"
  },
  {
    titulo: "Caudales de cuenca (Témez)",
    descripcion: "Mapa de Catalunya con red hidrográfica: marca un punto, delimita la cuenca sobre el MDT del ICGC, lee los usos del suelo del SIOSE y calcula los caudales para T = 2 a 500 años con lluvias del ACA. Informe técnico imprimible.",
    tematica: "Hidráulica",
    archivo: "herramientas/caudales-temez.html",
    estado: "activa"
  },
  {
    titulo: "Vigas de acero en ménsula",
    descripcion: "Comprobación de voladizos con perfiles normalizados (IPE, HEB, HEA…).",
    tematica: "Estructuras",
    archivo: "herramientas/viga-mensula.html",
    estado: "desarrollo"
  },
  {
    titulo: "Vigas continuas",
    descripcion: "Hasta 5 apoyos, voladizos en los extremos y perfil distinto en cada tramo. Envolventes con alternancia de sobrecargas, comprobaciones de resistencia y flecha, e informe imprimible.",
    tematica: "Estructuras",
    archivo: "herramientas/viga-continua.html",
    estado: "activa"
  },
  {
    titulo: "Clasificación del contratista",
    descripcion: "Contratos de obras (LCSP y RGLCAP): introduce el plazo y el importe de cada parte con su subgrupo y obtén los subgrupos exigibles (> 20 %) y su categoría, con gráficos y texto para el pliego. En castellano y catalán.",
    tematica: "Contratación",
    archivo: "herramientas/clasificacion-contratista.html",
    estado: "activa"
  },
  {
    titulo: "Planning de redacción",
    descripcion: "Planifica la redacción de un proyecto o documento por capítulos y trabajos, con vínculos, hitos, plazos contractuales y camino crítico. Gantt interactivo que se exporta a Excel, PDF y HTML.",
    tematica: "Utilidades",
    archivo: "herramientas/planning-redaccion.html",
    estado: "activa"
  }
];
