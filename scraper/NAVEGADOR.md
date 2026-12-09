# Relevamiento semanal con el navegador integrado de Claude

Desde diciembre de 2026 el relevamiento lo hace una tarea programada de Claude (martes 11:00, hora de Argentina)
en lugar del LaunchAgent de la Mac. Playwright queda bloqueado en Zonaprop y Argenprop, y el LaunchAgent fallaba
cuando la Mac recién despertaba sin red. El navegador integrado de la app de Claude (en la Mac de Dario) lee todos
los sitios como un visitante más.

Requisitos: la Mac prendida con la app de Claude abierta, y el hilo de la tarea vinculado a la Mac.

## Pasos

1. En el contenedor: `git pull` del repo y `cd scraper`. `FECHA` es el día en Argentina
   (`TZ=America/Argentina/Buenos_Aires date +%F`). `node navegador.mjs plan` lista las páginas y sus tareas.
2. Para cada página del plan, en el navegador integrado:
   - navegar a la URL;
   - inyectar el paquete del commit actual (`git rev-parse HEAD`):
     `(0,eval)(await (await fetch("https://raw.githubusercontent.com/DarioBallerini/radar-angostura/<COMMIT>/scraper/navegador/paquete.js")).text()); radar.correr([...ids])`
   - consultar `radar.estado()` cada 30–40 s (con `await new Promise(r => setTimeout(r, 35000))` antes, porque
     el javascript_tool corta a los 45 s) hasta que ninguna tarea diga «corriendo»;
   - `await radar.exportar([...ids])` devuelve `{sha, partes}`; traer `radar.parte(0)`, `radar.parte(1)`, …,
     pegarlas en un archivo del contenedor y correr `node navegador.mjs recibir FECHA archivo.b64 SHA`.
     Si el SHA no coincide, volver a traer las partes.
   - Si una tarea da error o 0 avisos, reintentarla una vez. Si sigue fallando, seguir: `armar` mantiene los
     datos anteriores de esa fuente («arrastrada») en vez de darla de baja.
3. `node navegador.mjs armar FECHA` arma `data/snapshot-FECHA.json`, `data/alquiler-FECHA.json` y `data/noticias.json`.
   Zonaprop debería traer casi todo lo que dice el portal (`total`); si trae mucho menos, revisar.
4. `node alertas.mjs --seco` arma el resumen (casas nuevas hasta el tope, bajas de precio, fuentes arrastradas).
5. Commit de `data/` («Relevamiento FECHA») y push a `main`: GitHub Pages publica en un par de minutos.

## Notas

- El paquete se regenera con `node navegador.mjs paquete` cada vez que cambia un extractor; está versionado.
- Zonaprop da 403 desde la página 10 de un listado; por eso se combinan el listado general y los ordenados por precio.
- `scrape.mjs` + `actualizar.sh` (Playwright) siguen funcionando para correr a mano, pero los portales quedan bloqueados.
