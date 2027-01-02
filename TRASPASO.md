# Traspaso: motorwayclosures

Última actualización: 30 dic 2026.

## Estado
- En vivo desde el 30 dic 2026: https://motorwayclosures.co.uk (Porkbun, vence 30 dic 2027, renovación automática).
- Search Console: propiedad de dominio verificada por TXT y sitemap enviado (84 páginas).
- Estadísticas: Cloudflare Web Analytics (`BEACON` en `src/pages.py`); no sale en la vista previa.
- `site/`: la página. Ya usa los cierres reales y las fechas del día.
- `src/fetch.py`: descarga todas las páginas de la API de National Highways. Si falta una, falla y no guarda nada.
- `src/parse.py`: convierte la lista en `closures.json` (carretera, sentido, tipo, texto claro, pueblo, horas en UTC, coordenadas). Primera lectura, 29 dic: 2.923 registros, 821 cierres distintos en 73 carreteras, ninguno sin leer.
- `data/towns.json`: pueblos de Inglaterra con más de 5.000 habitantes (GeoNames, CC BY 4.0, hay que citarlo en la web).
- `.github/workflows/data.yml`: corre las pruebas, descarga y guarda en la rama `data`. No publica la web (eso lo hace `publish.yml`).
- `tools/build_geo.py`: rehace `site/geo.js` con Natural Earth.

## Clave
Secreto `NH_API_KEY` en Settings > Secrets and variables > Actions. Nunca en el código, el chat ni los registros.

## Dos fuentes, y por qué
- La API de National Highways omite muchos cierres: el 29 dic faltaban 30 de los 54 cierres completos del reporte oficial de 7 días. Por eso `src/official.py` lee también ese reporte (hoja de cálculo pública, licencia OGL v3) y `parse.merge` une las dos.
- El reporte trae los desvíos señalizados, pero no coordenadas: se ubican por cruces (`data/junctions.json`), por nombres (`data/spots.json`) o por pueblos. Si algo no se puede ubicar, la web avisa en vez de callarlo.
- Para noches que el reporte aún no cubre, la respuesta es "Nothing so far", nunca "Looks fine".
- Un cierre que ya debía haber empezado y sigue "planned" se oculta, salvo que esté en el reporte.
- Cierres no planeados (accidentes): la API los da con 15 minutos de validez. No sirven para una web que se actualiza cada 3 horas.

## Cómo funciona la página
- `src/build.py` arma `dist/`: la herramienta (`site/`), una página por carretera (`src/pages.py`, textos en `data/roads.txt`), /tonight/, /roads/, /about/, /privacy/, /contact/, sitemap y robots.
- `python src/build.py --preview` hace la versión con enlaces relativos para la vista previa privada.
- `site/net.js`: red de vías. Si cambia, rehacer `site/geo.js` con `tools/build_geo.py`.
- Origen y destino: pueblos, distritos postales, aeropuertos o la ubicación del celular, que no sale del dispositivo.
- El enlace compartido lleva ?from=&to=&day=&time=. El botón de calendario baja un .ics.
- Si los datos tienen más de 36 horas sale un aviso arriba.
- Tonight, Roads y las páginas por carretera avisan si la noche que muestran ya pasó (`LATE` en `src/pages.py`).

## Cómo se encendió (hecho el 30 dic 2026)
1. DNS: 4 A a GitHub Pages, `www` CNAME a `davarooo.github.io`.
2. Settings > Pages: fuente "GitHub Actions", dominio propio y HTTPS forzado.
3. Variable `LIVE` = `yes` en Settings > Secrets and variables > Actions > Variables.
4. Correr `publish.yml`. Después publica solo: se pide cada hora porque GitHub retrasa o salta muchos turnos programados. El trabajo `keep-alive` hace un commit si pasan 30 días sin cambios (GitHub apaga los turnos a los 60).
5. Search Console: verificada y con /sitemap.xml. Falta Bing.

## Vigilancia
- `watch.yml` (pedido 6 veces por hora, porque GitHub se salta la mayoría) lee `closures.js` de la web en vivo con `tools/watch.py`. Más de 2 horas: pide otra publicación. Más de 6 horas: abre un aviso (issue) asignado al dueño, que GitHub manda por correo, y lo cierra solo cuando la web vuelve a estar al día.
- Para probarlo: Actions > Watch > Run workflow, con `alarm_hours` = 0.
- Medido del 30 dic 18:55 al 31 dic 12:50 UTC: 2 publicaciones y 2 vigilancias automáticas de 18 pedidas cada una, con un hueco de 7 h 18 min.
- Activador externo: un POST cada hora a `https://api.github.com/repos/Davarooo/motorwayclosures/actions/workflows/watch.yml/dispatches` con cuerpo `{"ref":"main"}` y un token limitado a este repositorio (Actions: Read and write). Así la publicación y el aviso no dependen de los turnos de GitHub.
- Límite sin ese activador: usa los mismos turnos de GitHub que `publish.yml`. Si GitHub no lanza ninguno de los dos, este aviso tampoco sale.
- Clave de National Highways: su web no indica caducidad; la cuenta se desactiva tras 12 meses sin uso (preguntas frecuentes del portal, 30 dic 2026).

## Pendiente
1. Prueba con conductores británicos.
2. Tramos fuera de la ruta: M48, A446, A414, B4065.
3. Después de unas semanas con visitas: AdSense, aviso de cookies y ampliar privacidad.
