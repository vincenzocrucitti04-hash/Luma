# Luma

Con Node 22 esegui `npm ci` e `npm run dev`. Apri http://localhost:3000.
Il catalogo pubblico si trova in `app/catalog.json` e le copie web in `public/fotografie/`.
Per importare nuovi scatti, aggiornare i luoghi e pubblicare leggi [la guida alle fotografie](GUIDA-FOTOGRAFIE.md).
La sezione Gestisci è riservata alle prove locali.

## Cartografia

Il rilievo statico e la mappa di altezza sono già in public. Per rigenerarli con node terrain.cjs servono:
- https://github.com/openpolis/geojson-italy/blob/master/geojson/limits_IT_regions.geojson in /tmp/regions.json (ISTAT, elaborazione Openpolis)
- https://s3.amazonaws.com/elevation-tiles-prod/terrarium/8/{x}/{y}.png in /tmp/dem/{x}/{y}.png per x 132–141 e y 89–101. Terrain Tiles, Mapzen. Fonti e attribuzioni https://github.com/tilezen/joerd/blob/master/docs/attribution.md

Proiezione equirettangolare con rilievo amplificato. La carta ha finalità illustrative.

## Test

Con Chromium installato tramite `npx playwright install chromium`, esegui `npm run build` e avvia `npm start -- -p 3100`. In un secondo terminale esegui `node catalog-check.cjs` per verificare il primo volume e `node motion-check.cjs` per le transizioni.

## Dominio e indicizzazione

Per usare un dominio personalizzato imposta `SITE_URL` su Vercel con l’URL completo in HTTPS e ripeti il deploy. In sua assenza la build usa `VERCEL_PROJECT_PRODUCTION_URL`, poi `VERCEL_URL` e infine localhost in locale. Le build con `VERCEL_ENV=preview` richiedono ai motori di ricerca di non indicizzare la pagina.
