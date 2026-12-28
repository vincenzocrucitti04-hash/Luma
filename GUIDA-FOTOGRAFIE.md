# Luma · Guida alle fotografie

## Cosa conserva il sito

Il primo volume comprende 45 scatti. Gli identificativi seguono il numero del file originale. Il 33 è identico al 12 e compare una sola volta. I titoli e i temi sono proposte editoriali modificabili. Gli originali non contengono date EXIF o GPS. Non usare la data di esportazione come anno di scatto.

| Percorso | Contenuto | Includere nella pubblicazione |
|---|---|---|
| `photos/` | JPEG, PNG o WebP sorgenti | No, conserva una copia privata |
| `public/fotografie/` | Tre WebP per scatto, privi di EXIF | Sì, tutta la cartella |
| `app/catalog.json` | Metadati, percorsi e identificativi | Sì |
| `scripts/import-photos.mjs` | Generatore locale | Sì, nel repository |
| IndexedDB | Raccolte personali e prove locali | No |

Un visitatore con un browser nuovo vede il catalogo grazie ai file distribuiti con il sito. Il pannello **Archivio → Gestisci** è disponibile solo in sviluppo. Il suo export contiene le prove locali. Conservalo separatamente e non sostituire il catalogo con quell’export.

## Aggiungere nuovi scatti

1. Conserva gli originali anche su un secondo supporto. `photos/` è ignorata da Git. Se manca, ricreala nella radice di Luma.
2. Copia nella cartella solo le immagini destinate al sito, senza sottocartelle. Verifica prima di pubblicare persone riconoscibili, indirizzi e altri dettagli visibili.
3. Dalla radice del progetto usa Node 22. Su una nuova macchina esegui prima `npm ci`.
4. Esegui `npm run photos:import`. Il terminale associa ogni file al suo ID. A parità di contenuto SHA-256, anche un file rinominato conserva lo stesso ID. I file precedenti non vengono cancellati.
5. Cerca i nuovi ID in `app/catalog.json` e completa i campi prima di pubblicare. Le nuove immagini sono subito visibili nell’archivio con titolo provvisorio. I WebP nuovi vanno in `da-catalogare` finché non li sposti. Puoi lasciarli lì perché la mappa legge i metadati.
6. Con `npm run dev` verifica l’anteprima su http://localhost:3000. Controlla immagine, titolo, filtri e apertura del punto nell’atlante.

Il lato lungo delle tre copie arriva rispettivamente a 400, 900 e 2400 px, senza ingrandire file piccoli. Le miniature alimentano mappa ed elenco, le anteprime la griglia, le immagini grandi la vista a schermo intero.

## Correggere una scheda

Modifica questi campi all’interno della voce esistente. Conserva ID, hash, dimensioni e percorsi.

```json
{
  "title": "La volta dipinta",
  "place": "Isole Eolie",
  "locality": "Lipari",
  "region": "Sicilia",
  "theme": "Cultura",
  "year": null,
  "locationId": "lipari",
  "provisional": false
}
```

- Per l’anno usa una stringa come `"2024"` oppure `null`. L’ordine delle voci determina l’ordine dell’archivio e la prima foto del luogo.
- Per aggiungere un punto crea in `app/locations.json` una chiave univoca come `"milano": {"name":"Milano","lat":45.46,"lon":9.19}`. Nel catalogo assegna `"locationId":"milano"` e `"place":"Milano"`. Senza locationId lo scatto resta consultabile in archivio.
- Per un monumento aggiungi una chiave con nome, coordinate e `"parent":"milano"`. Indica la nuova chiave in locationId della foto e conserva Milano in place. Usa un solo livello di parent. I punti sono riferimenti geografici indicativi, senza precisione GPS dello scatto. La spiaggia di Micheletto usa le coordinate fornite dall’autore.
- Le foto 11–13, 32 e 34 hanno posizione provvisoria. Cerca `"provisional": true`. Dopo la verifica cambia luogo, regione e coordinate e imposta `false`. La foto 9 non riporta un’attribuzione artistica non verificata.
- Seleziona un gruppo per vedere le miniature. Da 1,6× in poi puoi filtrare per luogo usando le etichette sul rilievo. Ogni anteprima apre la scheda editoriale.
- Spostare una foto da una città all’altra richiede solo di correggere i metadati. Se sposti anche i WebP, aggiorna `thumbnail`, `preview` e `src`. I percorsi iniziano con `/fotografie/`, senza `public`.

## Sostituire o eliminare

Per sostituire una foto, archivia il vecchio originale fuori da `photos/`, importa il nuovo e trasferisci i metadati alla nuova voce. Per conservare le raccolte dei visitatori assegna alla nuova voce il vecchio ID eliminando la vecchia voce. Mantieni i nuovi percorsi e il nuovo hash. Non duplicare ID.

Per eliminare, sposta l’originale fuori da `photos/`, rimuovi la voce e i tre WebP collegati. Un file dentro `public` resta accessibile via URL anche se togli la scheda. Prima di cancellare controlla che nessun’altra scheda usi quei percorsi. Conserva una copia privata. Un nuovo deploy non cancella vecchie versioni già distribuite.

## Pubblicazione su GitHub e Vercel

Esegui `npm run build`, poi `npm start` con il server di sviluppo fermo. Apri una finestra privata e verifica che le immagini siano presenti senza dati locali. La build usa i WebP già generati. Non eseguire l’import sul servizio di hosting.

Per la prima pubblicazione in un repository Git configurato, includi sorgenti, dipendenze dichiarate, lockfile, documentazione e tutta la cartella public. Per esempio:

```bash
git add .gitignore app public scripts package.json package-lock.json next.config.mjs README.md GUIDA-FOTOGRAFIE.md catalog-check.cjs
git status --short
git diff --cached --stat
```

Verifica che nella selezione non compaiano originali, credenziali o esportazioni locali. Quando sei pronto:

```bash
git commit -m "Pubblica il catalogo fotografico Luma"
git push
```

Su Vercel importa il repository GitHub come progetto Next.js, con radice del progetto Luma e build standard. Controlla l’anteprima prima della pubblicazione. Negli aggiornamenti successivi includi sempre insieme catalogo e copie web nello stesso commit. Verifica che il deploy del ramo di produzione sia riuscito e apri il sito pubblico in una finestra privata.

Se un’immagine manca, controlla il suo URL diretto, maiuscole e minuscole e la presenza nel repository. Se hai ancora l’originale corrispondente, `npm run photos:import` rigenera le copie mancanti. Se manca il catalogo, ripristinalo dal backup o da Git prima dell’importazione.


## Gruppi e numerazione

Il campo `place` identifica il gruppo sulla mappa e nel filtro Luoghi. Lipari è inclusa in Isole Eolie. Melito di Porto Salvo, Pentedattilo, Tropea e la spiaggia di Micheletto sono incluse in Calabria. Il campo `locality` conserva la località specifica, disponibile nella ricerca e nelle informazioni. Le coordinate rappresentano il gruppo.

La numerazione visibile segue l’ordine del catalogo, da sinistra a destra, poi dalla riga superiore a quella inferiore. Ogni filtro, ricerca o raccolta riparte da 001 e numera solo gli scatti visibili. Gli ID permanenti seguono il numero del file originale, quindi dopo il duplicato escluso la foto 033 del catalogo completo corrisponde a luma-0034.
