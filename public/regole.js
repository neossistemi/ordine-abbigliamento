// Regole dell'ordine abbigliamento: usate sia dalla pagina (browser) sia dalla funzione Netlify.
// - Tutto gratis: nessun prezzo, nessun conteggio gratis / a pagamento.
// - Ogni capo ha un `max` (in capi.json): quanti pezzi l'atleta puo' ordinare in tutto,
//   sommando tutti i suoi ordini. Body gara 2, gli altri capi 1.
// - I capi con `per` ("M" / "F") li vede solo chi ha lo stesso `sesso` in atleti.json:
//   body PRO per i ragazzi, body FLUX PRO per le ragazze.
(function (g) {
  // capi che l'atleta puo' ordinare
  const visibili = (atleta, capi) => capi.filter(c => !c.per || !atleta?.sesso || c.per === atleta.sesso);

  // taglie di un capo: tutte, oppure solo quelle elencate nel capo (campo facoltativo `taglie`)
  const taglieDi = (capo, cat) => Array.isArray(capo?.taglie) && capo.taglie.length
    ? cat.taglie.filter(t => capo.taglie.includes(t.sigla)) : cat.taglie;

  // "S (46)": la doppia taglia
  const etichetta = (cat, sigla) => {
    const t = (cat.taglie || []).find(t => t.sigla === sigla);
    return t ? `${t.sigla} (${t.num})` : String(sigla || '');
  };

  // pezzi gia' ordinati per capo, sommando tutti gli ordini: { CODICE: quantita' }
  const ordinati = ordini => {
    const m = {};
    for (const o of ordini || []) for (const r of o.righe || []) m[r.codice] = (m[r.codice] || 0) + r.qta;
    return m;
  };

  // quanti pezzi di quel capo l'atleta puo' ancora ordinare
  const residuo = (capo, ordini) => Math.max((capo.max || 1) - (ordinati(ordini)[capo.codice] || 0), 0);

  // pezzi che un atleta puo' ordinare in tutto (somma dei max dei capi che vede)
  const previsti = (atleta, capi) => visibili(atleta, capi).reduce((n, c) => n + (c.max || 1), 0);

  // Controlla le righe di un nuovo ordine, dati gli ordini precedenti.
  // Restituisce { righe, errori }: le righe sono ripulite e complete di nome e doppia taglia.
  function controlla(atleta, righe, precedenti, cat) {
    const ok = visibili(atleta, cat.capi), gia = ordinati(precedenti), somma = {}, out = [], errori = [];
    for (const r of righe || []) {
      const capo = ok.find(c => c.codice === r.codice);
      if (!capo) { errori.push('Capo non disponibile.'); continue; }
      const t = taglieDi(capo, cat).find(t => t.sigla === r.taglia);
      if (!t) { errori.push(`Scegli la taglia per ${capo.nome}.`); continue; }
      const qta = Math.floor(Number(r.qta));
      if (!(qta >= 1)) continue;
      somma[capo.codice] = (somma[capo.codice] || 0) + qta;
      const uguale = out.find(x => x.codice === capo.codice && x.taglia === t.sigla);
      if (uguale) uguale.qta += qta;
      else out.push({ codice: capo.codice, nome: capo.nome, taglia: t.sigla, tagliaTxt: etichetta(cat, t.sigla), qta });
    }
    for (const capo of ok) {
      const n = somma[capo.codice] || 0, max = capo.max || 1, prima = gia[capo.codice] || 0;
      if (n && prima + n > max) {
        errori.push(prima
          ? `${capo.nome}: ne hai già ordinati ${prima}, il massimo è ${max}.`
          : `${capo.nome}: il massimo è ${max}.`);
      }
    }
    return { righe: out, errori };
  }

  g.REGOLE = { visibili, taglieDi, etichetta, ordinati, residuo, previsti, controlla };
})(typeof window !== 'undefined' ? window : globalThis);
