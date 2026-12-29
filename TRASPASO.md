# Traspaso: motorwayclosures

Última actualización: 29 dic 2026.

## Estado
- Sin publicar. Pages apagado. Dominio previsto: motorwayclosures.co.uk (compra el 31 dic 2026).
- `site/`: vista previa con 87 cierres preparados a mano, del 4 al 10 de enero de 2027.
- `src/fetch.py`: descarga todas las páginas de la API de National Highways. Si falta una, falla y no guarda nada.
- `.github/workflows/data.yml`: corre las pruebas, descarga y guarda en la rama `data`. No publica la web.
- `tools/build_geo.py`: rehace `site/geo.js` con Natural Earth.

## Clave
Secreto `NH_API_KEY` en Settings > Secrets and variables > Actions. Nunca en el código, el chat ni los registros.

## Pendiente
1. Leer los cierres de la API de forma automática (carretera, sentido, cruces, horario, pueblo cercano).
2. Fechas reales y una página por carretera, más "tonight".
3. Pruebas que frenen la publicación con datos viejos o incompletos.
4. Publicación, dominio, sitemap, Search Console, IndexNow.
5. Privacidad, contacto, aviso de cookies y AdSense.
