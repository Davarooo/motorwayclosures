# Traspaso: motorwayclosures

Última actualización: 29 dic 2026.

## Estado
- Sin publicar. Pages apagado. Dominio previsto: motorwayclosures.co.uk (compra el 31 dic 2026).
- `site/`: la página. Ya usa los cierres reales y las fechas del día.
- `src/fetch.py`: descarga todas las páginas de la API de National Highways. Si falta una, falla y no guarda nada.
- `src/parse.py`: convierte la lista en `closures.json` (carretera, sentido, tipo, texto claro, pueblo, horas en UTC, coordenadas). Primera lectura, 29 dic: 2.923 registros, 821 cierres distintos en 73 carreteras, ninguno sin leer.
- `data/towns.json`: pueblos de Inglaterra con más de 5.000 habitantes (GeoNames, CC BY 4.0, hay que citarlo en la web).
- `.github/workflows/data.yml`: corre las pruebas, descarga y guarda en la rama `data`. No publica la web.
- `tools/build_geo.py`: rehace `site/geo.js` con Natural Earth.

## Clave
Secreto `NH_API_KEY` en Settings > Secrets and variables > Actions. Nunca en el código, el chat ni los registros.

## Cómo funciona la página
- `src/build.py` arma `dist/` con `closures.js` (horas de Reino Unido). `site/engine.js` une cada cierre a su vía y calcula la ruta en el navegador.
- Origen y destino: 1.500 pueblos, 2.200 distritos postales, 9 aeropuertos o la ubicación del celular, que no sale del dispositivo (`site/places.js`, se rehace con `tools/build_places.py`).
- Si los datos tienen más de 36 horas sale un aviso arriba.

## Pendiente
1. Vías con cierres que la ruta todavía no recorre: A500, M48, A56, A259, B4065, A43, A19 norte, A55, A446, A414, A52, M606, A556, M67. Faltan también la A1 al norte de Newcastle y la A64 a Scarborough.
2. Una página por carretera, más "tonight".
3. Publicación cada 3 horas, dominio, sitemap, Search Console, IndexNow.
4. Privacidad, contacto, aviso de cookies y AdSense.
