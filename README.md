# Herramientas de Ingeniería Civil

Web gratuita con calculadoras de ingeniería civil, publicada con GitHub Pages.

## Estructura

```
index.html          Portada con pestañas por temática y buscador
herramientas.js     Listado de herramientas (título, temática, archivo, estado)
herramientas/       Una página HTML por calculadora
  canal.html        Cálculo de canales (Manning)
  caudales-temez.html  Caudales de cuenca por Témez (mapa ICGC, MDT, SIOSE, lluvias ACA)
  viga-continua.html   Vigas continuas
  clasificacion-contratista.html  Clasificación del contratista (LCSP / RGLCAP), ES / CA
  planning-redaccion.html  Planning de redacción (Gantt, camino crítico, exportación a Excel, PDF y HTML)
.nojekyll           Indica a GitHub Pages que publique los archivos tal cual
```

## Añadir una herramienta

1. Sube el archivo `.html` de la calculadora a la carpeta `herramientas/`.
2. Añade su ficha en `herramientas.js` (copia un bloque y cambia los datos).
3. En unos minutos aparece en la web.

Temáticas disponibles: Hidráulica, Estructuras, Geotecnia, Firmes y viales, Topografía, Contratación, Utilidades.
