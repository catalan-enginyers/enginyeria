// =====================================================================
//  REGISTRO DE VERSIONES DE LA WEB Y DE CADA HERRAMIENTA
//
//  VERSIÓN  : sube con cambios estructurantes (cálculo, funciones nuevas,
//             rediseño). Al subir la versión, la revisión vuelve a 0.
//  REVISIÓN : sube con cambios pequeños (textos, correcciones, retoques).
//
//  Al modificar una herramienta, añade una línea AL PRINCIPIO de su
//  "historial". La primera línea es siempre la versión vigente: es la que
//  se ve en el pie de la página, en la portada y en el botón Información.
//
//  La versión 0 indica que la herramienta está en pruebas; al validarla pasa
//  a versión 1, revisión 0.
//
//  "ca" es el texto en catalán (solo hace falta en herramientas bilingües).
// =====================================================================

const VERSIONES = {

  "portada": {
    nombre: "Herramientas de Ingeniería Civil",
    descripcion: "Portada de la web, con las herramientas ordenadas por temática y buscador.",
    historial: [
      { version: 1, revision: 3, fecha: "29/12/2026", cambios: ["Etiqueta «En pruebas» para las herramientas que se están validando."] },
      { version: 1, revision: 2, fecha: "28/12/2026", cambios: ["Logo de Catalan Enginyers en la cabecera y como icono de la pestaña del navegador."] },
      { version: 1, revision: 1, fecha: "28/12/2026", cambios: ["Cada herramienta lleva junto al título un logo que identifica para qué sirve."] },
      { version: 1, revision: 0, fecha: "22/12/2026", cambios: ["Primera versión registrada."] }
    ]
  },

  "canal": {
    nombre: { es: "Cálculo de canales (Manning)", ca: "Càlcul de canals (Manning)" },
    descripcion: {
      es: "Cálculo en régimen uniforme de secciones rectangulares, trapezoidales y circulares, a partir del calado o del caudal.",
      ca: "Càlcul en règim uniforme de seccions rectangulars, trapezoïdals i circulars, a partir del calat o del cabal."
    },
    historial: [
      { version: 1, revision: 4, fecha: "29/12/2026", cambios: {
        es: ["Simulación 3D del flujo con la geometría, el calado, el caudal, la velocidad y las líneas de corriente en movimiento. También sale en el informe."],
        ca: ["Simulació 3D del flux amb la geometria, el calat, el cabal, la velocitat i les línies de corrent en moviment. També surt a l'informe."] } },
      { version: 1, revision: 3, fecha: "28/12/2026", cambios: { es: ["El informe impreso o en PDF sale sin logo."], ca: ["L'informe imprès o en PDF surt sense logotip."] } },
      { version: 1, revision: 2, fecha: "28/12/2026", cambios: { es: ["Logo de Catalan Enginyers en la cabecera y como icono de la pestaña del navegador."], ca: ["Logotip de Catalan Enginyers a la capçalera i com a icona de la pestanya del navegador."] } },
      { version: 1, revision: 1, fecha: "22/12/2026", cambios: {
        es: ["Selector de idioma castellano / catalán. El informe sale en el idioma seleccionado."],
        ca: ["Selector d'idioma castellà / català. L'informe surt en l'idioma seleccionat."] } },
      { version: 1, revision: 0, fecha: "22/12/2026", cambios: { es: ["Primera versión registrada."], ca: ["Primera versió registrada."] } }
    ]
  },

  "caudales-temez": {
    nombre: "Caudales de cuenca (Témez)",
    descripcion: "Delimitación de la cuenca sobre el MDT del ICGC y caudales de avenida por el método racional modificado de Témez, para T = 2 a 500 años.",
    historial: [
      { version: 1, revision: 1, fecha: "28/12/2026", cambios: ["Logo de Catalan Enginyers en la cabecera y como icono de la pestaña del navegador."] },
      { version: 1, revision: 0, fecha: "28/12/2026", cambios: [
        "Delimitación de la cuenca rehecha: vuelve a usar el MDT de 5 m del ICGC, analiza la zona a la mayor resolución posible y avisa si el dato no es fiable.",
        "El punto se ajusta al cauce más próximo y el agua puede pasar bajo los terraplenes.",
        "Lluvia por periodo de retorno leída de los mapas oficiales, con ventana para ver cada mapa.",
        "P0 por usos, pendiente y tipo de suelo según la tabla 2.3 de la Norma 5.2-IC; ayuda para elegir el número de curva y el P0 directo.",
        "Botones de información en cada dato, tabla resumen que se completa sola y datos del informe al principio."
      ] }
    ]
  },

  "descarga-presas": {
    nombre: "Descarga y vertido de presas",
    descripcion: "Caudal por desagües de fondo, desagües intermedios y aliviaderos según la geometría de la presa y el nivel del embalse.",
    historial: [
      { version: 1, revision: 1, fecha: "30/12/2026", cambios: ["Modelo 3D de la presa con las líneas de corriente y los valores definidos, y botón para activar o quitar el aspecto realista. También sale en el informe."] },
      { version: 1, revision: 0, fecha: "30/12/2026", cambios: ["Primera versión publicada: deja de estar en pruebas. Sin cambios de cálculo."] },
      { version: 0, revision: 2, fecha: "30/12/2026", cambios: [
        "Perfil Creager: croquis de la sección original y tabla de coordenadas, escaladas a la carga de diseño y con el punto de tangencia. La sección de la presa se dibuja con esa tabla.",
        "Válvulas: opción de introducir la curva del fabricante (Cd, K o Kv según la apertura)."
      ] },
      { version: 0, revision: 1, fecha: "29/12/2026", cambios: ["Versión de pruebas: tipos de presa, desagües, aliviaderos con pilas y vanos, tabla de caudales, croquis de planta y sección, curva de desagüe e informe."] }
    ]
  },

  "viga-continua": {
    nombre: "Vigas continuas de acero",
    descripcion: "Vigas de hasta 5 apoyos con voladizos y perfil distinto por tramo: envolventes, comprobaciones de resistencia y flecha, e informe.",
    historial: [
      { version: 1, revision: 1, fecha: "28/12/2026", cambios: ["Logo de Catalan Enginyers en la cabecera y como icono de la pestaña del navegador."] },
      { version: 1, revision: 0, fecha: "22/12/2026", cambios: ["Primera versión registrada."] }
    ]
  },

  "clasificacion-contratista": {
    nombre: { es: "Clasificación del contratista", ca: "Classificació del contractista" },
    descripcion: {
      es: "Subgrupos y categorías exigibles en contratos de obras según la LCSP y el RGLCAP, con texto para el pliego y para la memoria.",
      ca: "Subgrups i categories exigibles en contractes d'obres segons la LCSP i el RGLCAP, amb text per al plec i per a la memòria."
    },
    historial: [
      { version: 1, revision: 2, fecha: "28/12/2026", cambios: { es: ["El informe impreso o en PDF sale sin logo."], ca: ["L'informe imprès o en PDF surt sense logotip."] } },
      { version: 1, revision: 1, fecha: "28/12/2026", cambios: { es: ["Logo de Catalan Enginyers en la cabecera y como icono de la pestaña del navegador."], ca: ["Logotip de Catalan Enginyers a la capçalera i com a icona de la pestanya del navegador."] } },
      { version: 1, revision: 0, fecha: "22/12/2026", cambios: { es: ["Primera versión registrada."], ca: ["Primera versió registrada."] } }
    ]
  },

  "planning-redaccion": {
    nombre: "Planning de redacción",
    descripcion: "Planificación por capítulos y trabajos con vínculos, Gantt y camino crítico, exportable a Excel, PDF y HTML.",
    historial: [
      { version: 1, revision: 1, fecha: "28/12/2026", cambios: ["Logo de Catalan Enginyers en la cabecera y como icono de la pestaña del navegador."] },
      { version: 1, revision: 0, fecha: "22/12/2026", cambios: ["Primera versión registrada."] }
    ]
  }

};
