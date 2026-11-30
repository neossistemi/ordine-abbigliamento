# Ordine Abbigliamento – Team Neos Sistemi

Web app per far scegliere l'abbigliamento ai 12 atleti del team. È la "gemella" dell'app
Ordine Ruote: stessa grafica, stesso funzionamento, ma **tutto gratis** e con le taglie.

- **Atleti** → `https://<tuo-sito>.netlify.app/`
  Scelgono il proprio nome (nessuna password), per ogni capo la taglia e la quantità, poi convalidano l'ordine.
  - Capi: body gara, T-shirt tecnica, antivento, pantalone lungo di tuta, maglia felpata manica lunga.
  - **Body gara**: i ragazzi vedono solo il **PRO**, le ragazze solo il **FLUX PRO**.
  - **Quantità**: body gara massimo **2**, tutti gli altri capi massimo **1**.
    Il massimo vale in tutto, sommando gli ordini: chi ha già ordinato un capo non lo può ordinare di nuovo.
  - **Taglie doppie**: XXXS (40), XXS (42), XS (44), S (46), M (48), L (50), XL (52).
  Un ordine convalidato non si modifica. In "I miei ordini" l'atleta vede lo storico e lo stato (In attesa / Ordinato).
  Link personale: `https://<tuo-sito>.netlify.app/?atleta=falcioni`
- **Amministratore** → `https://<tuo-sito>.netlify.app/admin.html`
  - **Da ordinare**: ordini ricevuti; con **✓ Ordine evaso** passano in "Ordinati" (anche tutti insieme).
  - **Ordinati**: archivio per atleta; un ordine si può riportare in "Da ordinare".
  - **Totale per capo**: la scheda per fare l'ordine al fornitore. Per ogni capo, quanti pezzi di ogni taglia,
    il totale del capo e il totale generale. Ogni riga ha una casella da spuntare mentre si compila l'ordine.
    - **Da ordinare** / **Tutti gli ordini**: solo i non evasi, oppure tutta la stagione.
    - **"Stampa anche chi ha ordinato cosa"**: aggiunge una seconda pagina con una riga per atleta e una
      colonna per capo, con le taglie. Serve a distribuire l'abbigliamento quando arriva.
    - **Stampa l'ordine** stampa solo questa scheda, senza menu né pulsanti.
  - **Atleti e link**: link personali, ordini fatti e capi che ogni atleta può ancora ordinare.
  - Filtro per atleta, stampa di un ordine, di un atleta o della scheda intera.
    Se elimini un ordine, l'atleta può ordinare di nuovo quei capi.

## File

| File | Cosa contiene |
|---|---|
| `public/index.html` | Pagina atleti |
| `public/admin.html` | Pannello amministratore |
| `public/atleti.json` | Elenco atleti; `sesso` ("M" / "F") decide quale body vedono |
| `public/capi.json` | Taglie e capi: nome, massimo per atleta (`max`), foto (`img`) |
| `public/img/` | Foto dei capi (file dentro l'app, nessun collegamento esterno) |
| `public/app.css`, `public/common.js` | Grafica e funzioni comuni |
| `public/regole.js` | Regole: chi vede cosa, massimo per capo, controllo delle taglie |
| `netlify/functions/ordini.mjs` | Salvataggio ordini (Netlify Blobs) |
| `netlify.toml`, `package.json` | Configurazione Netlify |

## Pubblicazione su Netlify (una volta sola)

È un sito **nuovo**, separato da quello delle ruote: ha i suoi ordini e il suo link.

1. Crea un nuovo repository su GitHub (es. `ordine-abbigliamento`) e carica tutti i file dello zip.
2. Su Netlify: **Add new site → Import an existing project → GitHub** e scegli il repository.
   Lascia vuoto il "Build command"; la cartella da pubblicare (`public`) è già indicata in `netlify.toml`.
   > Non usare il trascinamento della cartella (Netlify Drop): non attiva il salvataggio degli ordini.
3. **Password amministratore**: *Site configuration → Environment variables → Add a variable*
   - Key: `ADMIN_PASSWORD` – Value: la password che vuoi usare (può essere la stessa dell'app ruote).
   Poi *Deploys → Trigger deploy → Deploy site* per applicarla.
4. **Email ad amministrazione@neossistemi.it**
   - *Forms* → se richiesto, **Enable form detection**, poi rifai il deploy.
   - *Forms → Submission notifications → Add notification → Email notification*:
     form `ordine-abbigliamento`, email `amministrazione@neossistemi.it`.
   - Se usi Outlook e le righe dell'email risultano unite: *File → Opzioni → Posta → Formato messaggio* →
     togli la spunta a "Rimuovi interruzioni di riga in eccesso nei messaggi di testo normale".
5. Prova: fai un ordine di test, controlla che arrivi l'email e che compaia in `admin.html`, poi eliminalo dal pannello.

## Modifiche frequenti

- **Foto dei capi**: metti il file in `public/img/` (es. `body-pro.jpg`) e scrivi il percorso nel campo `img`
  del capo in `public/capi.json` (es. `"img": "img/body-pro.jpg"`). Finché `img` è vuoto la scheda mostra "Foto in arrivo".
  Le foto sono verticali, formato 4:5 (800 × 1000 pixel): con un altro formato la scheda taglia i bordi.
  Quelle presenti vengono dal file dell'ordine al fornitore; manca solo l'antivento, che non ha ancora la bozza.
- **Massimo per capo**: campo `max` in `public/capi.json`.
- **Taglie**: elenco `taglie` in `public/capi.json`. Se un capo non esiste in tutte le taglie, aggiungi al capo
  l'elenco di quelle disponibili, es. `"taglie": ["XS", "S", "M", "L"]`.
- **Atleti**: `public/atleti.json`. Il campo `sesso` decide il body: `"M"` → PRO, `"F"` → FLUX PRO.
