/*
 * Buscador de lenguaje coloquial.
 *
 * No usa ningún servicio externo: normaliza el texto, recorta las palabras a
 * una raíz aproximada, expande sinónimos (data/synonyms.json) y puntúa cada
 * verificación según cuántos conceptos de la consulta comparte y lo raros que
 * son. Tolera erratas de una letra.
 *
 * Funciona en el navegador (window.ElDatoSearch) y en Node (require).
 */
(function (root) {
  'use strict';

  const STOPWORDS = new Set((
    'a al algo alguien algun alguna algunas alguno algunos ante antes asi aun aunque ' +
    'cada como con contra cual cuando de del desde donde dos e el ella ellas ellos en ' +
    'entre era eran es esa esas ese eso esos esta estaba estan estar estas este esto ' +
    'estos fue fueron ha habia han has hay he hoy la las le les lo los mas me mi mis ' +
    'mucho muy nada ni no nos o os otra otro para pero poco por porque que quien se ' +
    'sea segun ser si sin sobre son su sus tambien te tiene tienen todo todos tu un ' +
    'una unas uno unos y ya yo dicen dice dijo dijeron oido escuchado contado visto ' +
    'leido rollo cosa cosas verdad cierto rumor bulo bulos noticia paso pasado pasa ' +
    'raro rara va van vamos iba creo parece tipo gente queria saber'
  ).split(/\s+/));

  function normalize(text) {
    return String(text || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/ñ/g, 'n')
      .replace(/[^a-z0-9%]+/g, ' ')
      .trim();
  }

  function stem(word) {
    let w = word;
    if (w.length > 5 && w.endsWith('es')) w = w.slice(0, -2);
    else if (w.length > 4 && w.endsWith('s')) w = w.slice(0, -1);
    return w.length > 6 ? w.slice(0, 6) : w;
  }

  function tokens(text) {
    return normalize(text)
      .split(' ')
      .filter((t) => t && (t.length > 1 || /\d/.test(t)) && !STOPWORDS.has(t));
  }

  function editDistanceAtMostOne(a, b) {
    if (a === b) return true;
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0;
    let j = 0;
    let edits = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++edits > 1) return false;
      if (a.length > b.length) i++;
      else if (b.length > a.length) j++;
      else { i++; j++; }
    }
    return edits + (a.length - i) + (b.length - j) <= 1;
  }

  class Index {
    constructor(claims, synonymGroups) {
      this.claims = claims;
      this.phrases = [];          // [normalizedPhrase, groupId]
      this.stemToGroups = new Map();
      synonymGroups.forEach((group, gid) => {
        group.forEach((term) => {
          const n = normalize(term);
          if (n.includes(' ')) this.phrases.push([n, gid]);
          else this.addStemGroup(stem(n), gid);
        });
      });

      this.docs = claims.map((c) => this.analyze(c));
      const n = this.docs.length;
      const df = new Map();
      this.docs.forEach((d) => d.concepts.forEach((g) => df.set(g, (df.get(g) || 0) + 1)));
      this.conceptIdf = (g) => Math.log(1 + n / (df.get(g) || n));
      const sdf = new Map();
      this.docs.forEach((d) => new Set(d.stems.keys()).forEach((s) => sdf.set(s, (sdf.get(s) || 0) + 1)));
      this.stemIdf = (s) => Math.log(1 + n / (sdf.get(s) || n));
    }

    addStemGroup(s, gid) {
      if (!this.stemToGroups.has(s)) this.stemToGroups.set(s, new Set());
      this.stemToGroups.get(s).add(gid);
    }

    conceptsOf(text, stems) {
      const out = new Set();
      const norm = ' ' + normalize(text) + ' ';
      this.phrases.forEach(([p, gid]) => { if (norm.includes(' ' + p + ' ')) out.add(gid); });
      stems.forEach((s) => (this.stemToGroups.get(s) || []).forEach((g) => out.add(g)));
      return out;
    }

    analyze(claim) {
      const fields = [
        [claim.claim, 3],
        [(claim.keywords || []).join(' . '), 3],
        [claim.summary, 1],
        [(claim.facts || []).join(' . '), 0.6],
        [(claim.about || []).join(' . '), 1],
      ];
      const stems = new Map();
      let all = '';
      fields.forEach(([text, weight]) => {
        all += ' ' + text;
        tokens(text).forEach((t) => {
          const s = stem(t);
          stems.set(s, Math.max(stems.get(s) || 0, weight));
        });
      });
      return { stems, concepts: this.conceptsOf(all, stems.keys()) };
    }

    search(query, limit = 12) {
      const qTokens = tokens(query);
      if (!qTokens.length) return [];
      const qStems = [...new Set(qTokens.map(stem))];
      const qConcepts = this.conceptsOf(query, qStems);

      const results = this.docs.map((doc, i) => {
        let score = 0;
        const hits = new Set();
        qConcepts.forEach((g) => {
          if (doc.concepts.has(g)) score += 2 * this.conceptIdf(g);
        });
        qStems.forEach((s, k) => {
          if (doc.stems.has(s)) {
            score += doc.stems.get(s) * this.stemIdf(s);
            hits.add(qTokens[k] || s);
          } else if (s.length >= 5) {
            for (const [ds, w] of doc.stems) {
              if (ds.length >= 5 && editDistanceAtMostOne(s, ds)) {
                score += 0.6 * w * this.stemIdf(ds);
                hits.add(qTokens[k] || s);
                break;
              }
            }
          }
        });
        return { claim: this.claims[i], score, hits: [...hits] };
      });

      const best = Math.max(0, ...results.map((r) => r.score));
      return results
        .filter((r) => r.score > 1.2 && r.score >= best * 0.35)
        .sort((a, b) => b.score - a.score)
        .slice(0, limit);
    }
  }

  const api = { Index, normalize, tokens, stem };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ElDatoSearch = api;
})(typeof window !== 'undefined' ? window : globalThis);
