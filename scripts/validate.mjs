// Comprueba que los datos de la web están bien formados.
// Uso: node scripts/validate.mjs
// Sale con código 1 si encuentra errores (la CI bloquea el despliegue).

import { readFileSync } from 'node:fs';

const VERDICTS = ['falso', 'enganoso', 'sin-pruebas', 'contexto', 'cierto', 'prediccion', 'abierto'];
const TOPICS = ['derechos', 'proceso', 'voto-correo', 'papeletas', 'censo', 'resultados', 'encuestas',
  'debate', 'migracion', 'pensiones', 'seguridad', 'economia', 'sanidad', 'ia'];
const ISO = /^\d{4}-\d{2}-\d{2}$/;

const errors = [];
const fail = (msg) => errors.push(msg);
const load = (p) => {
  try { return JSON.parse(readFileSync(new URL('../' + p, import.meta.url), 'utf8')); }
  catch (e) { fail(`${p}: no es JSON válido (${e.message})`); return null; }
};

const claimsData = load('data/claims.json');
const timeline = load('data/timeline.json');
const synonyms = load('data/synonyms.json');

const ids = new Set();
if (claimsData) {
  if (!ISO.test(claimsData.updated || '')) fail('claims.json: "updated" debe ser una fecha AAAA-MM-DD');
  (claimsData.claims || []).forEach((c, i) => {
    const where = `claims[${i}] (${c.id || 'sin id'})`;
    if (!/^[a-z0-9-]+$/.test(c.id || '')) fail(`${where}: id debe ir en minúsculas con guiones`);
    if (ids.has(c.id)) fail(`${where}: id repetido`);
    ids.add(c.id);
    if (!c.claim || c.claim.length < 10) fail(`${where}: falta la afirmación`);
    if (!VERDICTS.includes(c.verdict)) fail(`${where}: veredicto "${c.verdict}" no válido`);
    if (!c.summary || c.summary.length < 30) fail(`${where}: el resumen es demasiado corto`);
    if (!ISO.test(c.date || '')) fail(`${where}: fecha no válida`);
    if (!Array.isArray(c.topics) || !c.topics.length) fail(`${where}: necesita al menos un tema`);
    (c.topics || []).forEach((t) => { if (!TOPICS.includes(t)) fail(`${where}: tema "${t}" desconocido`); });
    if (!Array.isArray(c.about) || !c.about.length) fail(`${where}: indica a quién señala ("about")`);
    if (!Array.isArray(c.sources) || !c.sources.length) fail(`${where}: toda verificación necesita al menos una fuente`);
    (c.sources || []).forEach((s, j) => {
      if (!s.name) fail(`${where}: la fuente ${j} no tiene nombre`);
      if (!/^https:\/\//.test(s.url || '')) fail(`${where}: la fuente ${j} necesita una URL https`);
    });
    if (!Array.isArray(c.facts)) fail(`${where}: "facts" debe ser una lista (puede estar vacía)`);
  });
}

if (timeline) {
  let prev = '';
  (timeline.events || []).forEach((ev, i) => {
    const where = `timeline[${i}] (${ev.title || 'sin título'})`;
    if (!ISO.test(ev.date || '')) fail(`${where}: fecha no válida`);
    if (ev.date < prev) fail(`${where}: los eventos deben ir en orden cronológico`);
    prev = ev.date;
    if (!ev.title || !ev.text) fail(`${where}: faltan título o texto`);
    if (!/^https:\/\//.test(ev.source || '')) fail(`${where}: necesita una fuente https`);
    (ev.claims || []).forEach((id) => { if (!ids.has(id)) fail(`${where}: enlaza a una verificación que no existe (${id})`); });
  });
}

if (synonyms && !Array.isArray(synonyms.groups)) fail('synonyms.json: falta "groups"');

if (errors.length) {
  console.error(`✗ ${errors.length} error(es):\n` + errors.map((e) => '  - ' + e).join('\n'));
  process.exit(1);
}
console.log(`✓ ${ids.size} verificaciones y ${(timeline?.events || []).length} eventos correctos`);
