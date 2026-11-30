// Funzioni condivise tra pagina atleti e pannello amministratore.
window.NEOS = {
  // "1 capo" / "3 capi"
  capi(n) { return `${n} ${n === 1 ? 'capo' : 'capi'}`; },
  totale(righe) { return (righe || []).reduce((t, r) => t + r.qta, 0); },
  data(iso) {
    try { return new Date(iso).toLocaleString('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }
    catch { return iso; }
  },
  esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  },
  async json(url, opts) {
    const r = await fetch(url, { cache: 'no-store', ...opts });
    let d = {};
    try { d = await r.json(); } catch {}
    if (!r.ok) throw new Error(d.errore || `Errore ${r.status}`);
    return d;
  }
};
