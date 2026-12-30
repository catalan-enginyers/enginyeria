# Herramientas de Ingeniería Civil

Web gratuita con calculadoras de ingeniería civil, publicada con GitHub Pages.

## Estructura

```
index.html          Portada con pestañas por temática y buscador
herramientas.js     Listado de herramientas (título, temática, archivo, estado)
comun/              Lo que comparten todas las páginas
  comun.css         Cabecera, pie, colores y ventana de información
  comun.js          Pone el logo en la cabecera, muestra la versión en el pie y abre el registro de versiones
  versiones.js      Registro de versiones de cada herramienta
  three.min.js      Biblioteca de gráficos 3D (Three.js r128, licencia MIT); la usan canal.html y descarga-presas.html
  icono.svg / .png  Icono de la pestaña del navegador y del móvil
herramientas/       Una página HTML por calculadora
  canal.html        Cálculo de canales (Manning), con simulación 3D del flujo
  caudales-temez.html  Caudales de cuenca por Témez (MDT ICGC, usos SIOSE, P0 de la 5.2-IC, mapas de lluvia del SMC)
  descarga-presas.html  Descarga y vertido de presas: desagües y aliviaderos
  descarga-presas-3d.js  Modelo 3D de la herramienta de presas
  viga-continua.html   Vigas continuas
  clasificacion-contratista.html  Clasificación del contratista (LCSP / RGLCAP), ES / CA
  planning-redaccion.html  Planning de redacción (Gantt, camino crítico, exportación a Excel, PDF y HTML)
.nojekyll           Indica a GitHub Pages que publique los archivos tal cual
```

## Añadir una herramienta

1. Sube el archivo `.html` de la calculadora a la carpeta `herramientas/`.
2. Añade su ficha en `herramientas.js` (copia un bloque y cambia los datos). El logo de la portada se elige con `icono`, entre los dibujos de `ICONOS` del mismo archivo.
3. Añade su ficha en `comun/versiones.js` con versión 1 y revisión 0.
4. En unos minutos aparece en la web.

Todas las herramientas llevan los mismos elementos (copia los de `canal.html`):

- `<body data-herramienta="nombre-del-archivo">` y la hoja `../comun/comun.css`, con las tres líneas del icono (`rel="icon"`) justo antes.
- Cabecera `cab-web` (el logo se añade solo) con el botón «← Volver a herramientas» y el botón «Información».
- Pie `pie-web` con el aviso legal y la línea de versión (`data-version`).
- `../comun/versiones.js` y `../comun/comun.js` al final de la página.

## Versiones

Cada herramienta tiene **versión** y **revisión**:

- **Versión**: cambios estructurantes (cálculo, funciones nuevas, rediseño). Al subirla, la revisión vuelve a 0.
- **Revisión**: cambios pequeños (textos, correcciones, retoques).
- **En pruebas**: versión 0 y `estado: "pruebas"` en `herramientas.js`. Al validarla pasa a versión 1, revisión 0 y `estado: "activa"`, y se quita el aviso de la página.

Cada vez que se modifica una herramienta hay que añadir una línea al principio de su `historial` en `comun/versiones.js`, con la fecha y una explicación breve de lo que cambia respecto a la anterior. El pie, la portada y el botón «Información» se actualizan solos.

Temáticas disponibles: Hidráulica, Estructuras, Geotecnia, Firmes y viales, Topografía, Contratación, Utilidades.
