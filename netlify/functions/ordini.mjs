// API ordini abbigliamento (Netlify Blobs). Ogni ordine convalidato resta nello storico.
// Tutto gratis. Ogni capo ha un massimo per atleta, contato su tutti i suoi ordini
// (regole in public/regole.js, capi e taglie in public/capi.json).
//   GET    /api/ordini?atleta=<id>         -> storico dell'atleta
//   POST   /api/ordini {atleta,righe,note} -> nuovo ordine (righe: codice, taglia, qta)
//   GET    /api/ordini?tutti=1             -> tutti gli ordini          (header x-admin-password)
//   PATCH  /api/ordini?ordine=<chiave> {stato} -> "da_ordinare" | "ordinato" (header x-admin-password)
//   DELETE /api/ordini?ordine=<chiave>     -> elimina un ordine         (header x-admin-password)
import { getStore } from "@netlify/blobs";
import atleti from "../../public/atleti.json";
import catalogo from "../../public/capi.json";
import "../../public/regole.js";
const { controlla } = globalThis.REGOLE;

const ATL = Object.fromEntries(atleti.map(a => [a.id, a]));
const store = () => getStore({ name: "ordini-abbigliamento", consistency: "strong" });

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

const pezzi = righe => righe.reduce((s, r) => s + r.qta, 0);

function controllaAdmin(req) {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw) return json({ errore: "Password amministratore non impostata su Netlify (variabile ADMIN_PASSWORD)." }, 500);
  if (req.headers.get("x-admin-password") !== pw) return json({ errore: "Password errata." }, 401);
  return null;
}

// Tutti gli ordini di un atleta, dal più vecchio
async function ordiniAtleta(s, id) {
  const { blobs } = await s.list({ prefix: "ordine-" + id + "-" });
  const list = (await Promise.all(blobs.map(async b => {
    const o = await s.get(b.key, { type: "json" });
    return o ? { stato: "da_ordinare", ...o, chiave: b.key } : null;
  }))).filter(o => o && o.atleta === id);
  return list.sort((a, b) => a.inviatoIl.localeCompare(b.inviatoIl) || (a.numero || 0) - (b.numero || 0));
}

// Rinumera gli ordini in ordine cronologico (serve dopo l'eliminazione di un ordine)
async function rinumera(s, id) {
  const lista = await ordiniAtleta(s, id);
  for (const [i, o] of lista.entries()) {
    if (o.numero === i + 1) continue;
    const { chiave, ...dati } = { ...o, numero: i + 1 };
    await s.setJSON(chiave, dati);
  }
}

export default async (req) => {
  const url = new URL(req.url);
  const s = store();

  if (req.method === "GET" && url.searchParams.has("tutti")) {
    const no = controllaAdmin(req); if (no) return no;
    const ordini = (await Promise.all(atleti.map(a => ordiniAtleta(s, a.id)))).flat();
    return json({ ordini, atleti });
  }

  if (req.method === "GET") {
    const a = ATL[url.searchParams.get("atleta")];
    if (!a) return json({ errore: "Atleta non trovato." }, 404);
    return json({ ordini: await ordiniAtleta(s, a.id) });
  }

  if (req.method === "POST") {
    let body;
    try { body = await req.json(); } catch { return json({ errore: "Richiesta non valida." }, 400); }
    const a = ATL[body?.atleta];
    if (!a) return json({ errore: "Atleta non trovato." }, 404);
    const chieste = (Array.isArray(body.righe) ? body.righe : []).slice(0, 40)
      .map(r => ({ codice: String(r?.codice ?? "").slice(0, 60), taglia: String(r?.taglia ?? "").slice(0, 10), qta: Math.floor(Number(r?.qta)) }))
      .filter(r => r.codice && r.qta >= 1 && r.qta <= 99);
    if (!chieste.length) return json({ errore: "Il carrello è vuoto." }, 400);

    const prima = await ordiniAtleta(s, a.id);
    const c = controlla(a, chieste, prima, catalogo);
    if (c.errori.length) return json({ errore: c.errori.join(" ") }, 400);
    if (!c.righe.length) return json({ errore: "Il carrello è vuoto." }, 400);

    const ora = new Date().toISOString();
    // la parte casuale evita che due ordini inviati nello stesso istante si sovrascrivano
    const chiave = `ordine-${a.id}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const ordine = {
      atleta: a.id, nome: `${a.nome} ${a.cognome}`, numero: prima.length + 1,
      righe: c.righe, totale: pezzi(c.righe),
      note: String(body.note ?? "").slice(0, 1000).trim(),
      inviatoIl: ora,
      stato: "da_ordinare",
    };
    await s.setJSON(chiave, ordine);
    return json({ ordine: { ...ordine, chiave }, ordini: [...prima, { ...ordine, chiave }] });
  }

  if (req.method === "PATCH") {
    const no = controllaAdmin(req); if (no) return no;
    const chiave = url.searchParams.get("ordine") || "";
    let body; try { body = await req.json(); } catch { body = {}; }
    if (!["da_ordinare", "ordinato"].includes(body.stato)) return json({ errore: "Stato non valido." }, 400);
    const o = chiave.startsWith("ordine-") ? await s.get(chiave, { type: "json" }) : null;
    if (!o) return json({ errore: "Ordine non trovato." }, 404);
    const nuovo = { ...o, stato: body.stato, evasoIl: body.stato === "ordinato" ? new Date().toISOString() : null };
    await s.setJSON(chiave, nuovo);
    return json({ ordine: { ...nuovo, chiave } });
  }

  if (req.method === "DELETE") {
    const no = controllaAdmin(req); if (no) return no;
    const chiave = url.searchParams.get("ordine") || "";
    const o = chiave.startsWith("ordine-") ? await s.get(chiave, { type: "json" }) : null;
    if (!o || !ATL[o.atleta]) return json({ errore: "Ordine non trovato." }, 404);
    await s.delete(chiave);
    await rinumera(s, o.atleta);
    return json({ ok: true });
  }

  return json({ errore: "Metodo non consentito." }, 405);
};

export const config = { path: "/api/ordini" };
