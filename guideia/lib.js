// Fonctions pures : géographie, tri des lieux, circuits. Testées par tests.mjs.
export function dist(a, b) { // mètres
  const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 12742000 * Math.asin(Math.min(1, Math.sqrt(h)));
}
export const fmtDist = m => m < 950 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`;
export const fmtDur = s => { const m = Math.max(1, Math.round(s / 60)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`; };

// Articles géolocalisés qui ne sont pas des lieux à visiter
const NOT_TITLE = /^(canton|arrondissement|aire (urbaine|d'attraction)|unité urbaine|siège d|bataille|blocus|combat|poche de|attentat|affaire|diocèse|archidiocèse|liste |communauté (de|d')|société|association|ligne |festival|centre hospitalier|hôpital|parc des expositions|raid|opération|explosion|accident|incendie|tremblement|séisme|traité|édit)|^université|^(collège|lycée|école|institut) /i;
const NOT_DESC = /\b(canton|arrondissement|aire urbaine|unité urbaine|intercommunalité|communauté (de communes|d'agglomération|urbaine)|circonscription|département français|région française|association|festival|entreprise|club|équipe|bataille|siège \(|école|collège|lycée|université|hôpital|clinique|aérodrome|aéroport|établissement humain|quotidien|journal|station de radio|compétition|course)\b/i;
const TOWN = /\b(commune|ville|village|bastide|hameau|cité médiévale)\b/i;
const THEMES = [
  ['eglises', 'Églises et abbayes', /église|cathédrale|chapelle|abbaye|basilique|temple|prieuré|couvent|monastère|lanterne des morts|clocher/i],
  ['mer', 'Tours, forts et port', /\btour\b|\bfort|citadelle|château|phare|port\b|rempart|bastion|\bporte\b|donjon/i],
  ['musees', 'Musées et culture', /musée|muséum|aquarium|théâtre|galerie/i],
  ['demeures', 'Rues et belles demeures', /hôtel|maison|villa|palais|manoir|\brue\b|\bplace\b|café/i],
];
export const isTown = p => /^(ancienne )?(ville|commune|village)|commune (française|nouvelle)|ville .*française/i.test(p.desc);
export function themeOf(p) {
  for (const [k, , re] of THEMES) if (re.test(p.title)) return k;
  for (const [k, , re] of THEMES) if (re.test(p.desc)) return k;
  return 'autre';
}
export function toPois(pages, transport) {
  const seen = new Map();
  for (const p of pages) {
    const c = p.coordinates?.[0];
    if (!c || seen.has(p.pageid)) continue;
    const q = { id: p.pageid, title: p.title, desc: p.description || '', lat: c.lat, lon: c.lon };
    const town = isTown(q);
    if (NOT_TITLE.test(q.title) || (!town && NOT_DESC.test(q.desc))) continue;
    if (town && transport !== 'voiture') continue;
    q.theme = town ? 'villages' : themeOf(q);
    let w = 1;
    if (town) w = 0.35; // articles de communes très longs, sans être plus intéressants
    else if (/^(maison|immeuble|hôtel [a-zé]+ |villa|gare)/i.test(q.title) && !/hôtel de ville/i.test(q.title)) w = 0.7;
    else if (q.theme !== 'autre') w = 1.25;
    q.score = Math.sqrt(p.length || 1) * w;
    seen.set(p.pageid, q);
  }
  return [...seen.values()].sort((a, b) => b.score - a.score);
}

// Ordre de visite : plus proche voisin, puis 2-opt sur un chemin ouvert
export function order(points, start) {
  const left = [...points], out = [];
  let cur = start;
  while (left.length) {
    let bi = 0;
    if (cur) left.forEach((p, i) => { if (dist(cur, p) < dist(cur, left[bi])) bi = i; });
    cur = left.splice(bi, 1)[0]; out.push(cur);
  }
  const d = (a, b) => a && b ? dist(a, b) : 0;
  for (let improved = true, n = 0; improved && n < 50; n++) {
    improved = false;
    for (let i = 0; i < out.length - 1; i++) for (let j = i + 1; j < out.length; j++) {
      const a = i ? out[i - 1] : start, before = d(a, out[i]) + d(out[j], out[j + 1]), after = d(a, out[j]) + d(out[i], out[j + 1]);
      if (after < before - 0.01) { out.splice(i, j - i + 1, ...out.slice(i, j + 1).reverse()); improved = true; }
    }
  }
  return out;
}
export const pathLen = (pts, start) => pts.reduce((s, p, i) => s + (i ? dist(pts[i - 1], p) : start ? dist(start, p) : 0), 0);

export function buildCircuits(pois, start) {
  const list = [], add = (id, name, set) => { const stops = order(set, start); list.push({ id, name, stops, len: pathLen(stops) * 1.3 }); };
  if (pois.length < 2) return list;
  add('essentiel', "L'essentiel", pois.slice(0, 6));
  if (pois.length > 8) add('grand', 'Le grand tour', pois.slice(0, 12));
  const names = [...THEMES.map(t => [t[0], t[1]]), ['villages', 'Villes et villages']];
  names.map(([k, n]) => [k, n, pois.filter(p => p.theme === k)]).filter(t => t[2].length >= 3)
    .sort((a, b) => b[2].length - a[2].length).slice(0, 2).forEach(([k, n, s]) => add(k, n, s.slice(0, 8)));
  return list;
}

// Lieu à annoncer : le plus proche, à portée, pas encore annoncé
export function nearby(pos, pois, done, transport) {
  const reach = transport === 'voiture' ? 600 : 40 + Math.min(pos.acc || 0, 30);
  let best = null;
  for (const p of pois) {
    if (done.has(p.id)) continue;
    const d = dist(pos, p);
    if (d <= reach && (!best || d < best.d)) best = { p, d };
  }
  return best?.p || null;
}
// Phrases complètes d'un texte en cours d'écriture ; le reste attend la suite
export function sentences(text, final) {
  const out = []; let from = 0;
  const re = /[.!?…]+[»"”)]*\s+|\n+/g;
  for (let m; (m = re.exec(text));) {
    const s = text.slice(from, re.lastIndex);
    if (/\b(M|St|Ste|Mme|Mgr|Dr|av|apr|[A-Z])\.\s+$/.test(s)) continue;
    if (s.trim()) out.push(s.trim());
    from = re.lastIndex;
  }
  if (final && text.slice(from).trim()) out.push(text.slice(from).trim());
  return out;
}

// Morceaux assez longs pour une diction fluide ; le dernier attend la fin du texte
export function chunks(text, final) {
  const out = []; let cur = '';
  for (const s of sentences(text, final)) { cur += (cur ? ' ' : '') + s; if (cur.length >= 160) { out.push(cur); cur = ''; } }
  if (final && cur) out.push(cur);
  return out;
}
// Ce qui se lit mal à voix haute : références, phonétique, parenthèses savantes
export const speakable = t => t.replace(/\[[^\]]*\]/g, '').replace(/\([^()]*\)/g, '').replace(/\bav\. J\.-C\./g, 'avant Jésus-Christ').replace(/\bapr\. J\.-C\./g, 'après Jésus-Christ').replace(/\s+([,.;:!?])/g, (m, c) => (/[,.]/.test(c) ? c : ' ' + c)).replace(/\s{2,}/g, ' ').trim();
// Voix françaises, de la plus naturelle à la plus robotique
const ROBOT = /eddy|flo\b|grandma|grandpa|grand-m|grand-p|mamie|papi|reed|rocko|sandy|shelley|eloquence|espeak|compact/i;
export const rankVoices = list => {
  const score = v => (/premium/i.test(v.name + v.voiceURI) ? 40 : /enhanced|améliorée|natural|neural|siri/i.test(v.name + v.voiceURI) ? 30 : 0) + (/audrey|aurélie|aurelie|google/i.test(v.name) ? 8 : /thomas|marie/i.test(v.name) ? 6 : 0) + (/^fr[-_]FR/i.test(v.lang) ? 5 : 0) - (ROBOT.test(v.name + v.voiceURI) ? 20 : 0);
  return list.filter(v => /^fr/i.test(v.lang)).sort((a, b) => score(b) - score(a));
};

// Circuit proposé par Claude : on ne garde que des lieux réellement connus, sans doublon
export function customCircuit(raw, pool) {
  let d; try { d = JSON.parse(raw); } catch { return null; }
  const byId = new Map(pool.map(p => [p.id, p])), seen = new Set(), stops = [];
  for (const s of Array.isArray(d?.stops) ? d.stops : []) {
    const p = byId.get(Number(s?.id)); if (!p || seen.has(p.id)) continue;
    seen.add(p.id); stops.push({ ...p, why: String(s.why || '') });
  }
  if (stops.length < 2) return null;
  const o = order(stops.slice(0, 15), null);
  return { id: 'perso-' + Date.now(), custom: true, name: String(d.name || 'Circuit sur mesure').slice(0, 80), intro: String(d.intro || ''), stops: o, len: pathLen(o) * 1.3 };
}

/* ---------- Carnet et image souvenir ---------- */
// Regroupe les éléments pris au même endroit (à moins de m mètres du premier)
export function groupNear(items, m) {
  const out = [];
  for (const it of items) { if (it.lat == null) continue; const g = out.find(g => dist(g, it) <= m); g ? g.items.push(it) : out.push({ lat: it.lat, lon: it.lon, items: [it] }); }
  return out;
}
// Journal d'une visite : lieux racontés et photos, dans l'ordre, chaque photo rattachée au lieu le plus proche
export function journal(visits, photos) {
  const steps = [], loose = [];
  for (const v of visits) { // un lieu raconté deux fois ne fait qu'une étape
    const same = steps.find(s => s.title === v.title && dist(s, v) < 150);
    if (same) same.text += '\n' + v.text; else steps.push({ title: v.title, lat: v.lat, lon: v.lon, t: v.t, text: v.text, photos: [] });
  }
  for (const p of photos) {
    if (p.on) continue;
    const best = p.lat == null ? null : steps.map(s => [dist(s, p), s]).sort((a, b) => a[0] - b[0])[0];
    if (best && best[0] < 150) best[1].photos.push(p); else loose.push(p);
  }
  for (const g of groupNear(loose, 60)) steps.push({ title: g.items.find(p => p.label)?.label || 'En chemin', lat: g.lat, lon: g.lon, t: g.items[0].id, text: '', photos: g.items });
  const lost = loose.filter(p => p.lat == null);
  if (lost.length) steps.push({ title: 'Sans position', t: lost[0].id, text: '', photos: lost });
  for (const p of photos.filter(p => p.on)) { // rattachées à la main : l'endroit choisi l'emporte sur la distance
    const s = steps.find(s => s.title === p.on && (p.lat == null ? s.lat == null : s.lat != null && dist(s, p) < 150));
    if (s) s.photos.push(p); else steps.push({ title: p.on, lat: p.lat, lon: p.lon, t: p.id, text: '', photos: [p] });
  }
  return steps.sort((a, b) => a.t - b.t);
}
export const mercator = (lat, lon, z) => { const n = 256 * 2 ** z, s = Math.sin(lat * Math.PI / 180); return [(lon + 180) / 360 * n, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n]; };
// Cadrage : zoom, échelle et origine pour faire tenir les points dans une boîte de l'image
export function frame(points, box, maxZoom = 17) {
  const w = points.map(p => mercator(p.lat, p.lon, 0)), xs = w.map(p => p[0]), ys = w.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const zf = Math.min(maxZoom, Math.log2(Math.min(box.w / Math.max(x1 - x0, 1e-9), box.h / Math.max(y1 - y0, 1e-9)))), z = Math.max(1, Math.round(zf)), k = 2 ** zf;
  const ox = box.x + box.w / 2 - (x0 + x1) / 2 * k, oy = box.y + box.h / 2 - (y0 + y1) / 2 * k;
  return { z, tile: 256 * k / 2 ** z, ox, oy, at: (lat, lon) => { const m = mercator(lat, lon, 0); return [m[0] * k + ox, m[1] * k + oy]; } };
}
// Écarte les vignettes pour qu'elles ne se recouvrent pas, sans sortir de la boîte
export function spread(cards, size, box) {
  const sz = i => Array.isArray(size) ? size[i] : size; // les petites pastilles partent de leur point exact
  const c = cards.map(([x, y], i) => sz(i) < 100 ? { x, y, h: sz(i) / 2 } : { x: x + Math.cos(i * 2.4) * sz(i) * 0.9, y: y - sz(i) * 0.8 + Math.sin(i * 2.4) * sz(i) * 0.3, h: sz(i) / 2 });
  const clamp = p => { p.x = Math.min(box.x + box.w - p.h, Math.max(box.x + p.h, p.x)); p.y = Math.min(box.y + box.h - p.h, Math.max(box.y + p.h, p.y)); };
  c.forEach(clamp);
  for (let n = 0; n < 300; n++) {
    let moved = false;
    for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) {
      const dx = c[j].x - c[i].x || 0.1, dy = c[j].y - c[i].y || 0.1, need = (c[i].h + c[j].h) * 1.06, ax = need - Math.abs(dx), ay = need - Math.abs(dy);
      if (ax <= 0 || ay <= 0) continue;
      moved = true;
      if (ax < ay) { const s = Math.sign(dx) * ax / 2; c[i].x -= s; c[j].x += s; } else { const s = Math.sign(dy) * ay / 2; c[i].y -= s; c[j].y += s; }
      clamp(c[i]); clamp(c[j]);
    }
    if (!moved) break;
  }
  return c.map(p => [p.x, p.y]);
}
// Cap continu : évite le tour complet quand on passe de 359° à 1°
export const turn = (from, to) => from + ((to - from) % 360 + 540) % 360 - 180;

// Trajet lisible : sans piétinement ni petites boucles, réduit à ses grandes lignes
export function simplifyTrack(track, stops = []) {
  let p = track.map(t => ({ lat: t[0], lon: t[1] })); if (p.length < 3) return p;
  const la = p.map(q => q.lat), lo = p.map(q => q.lon);
  const tol = Math.max(12, dist({ lat: Math.min(...la), lon: Math.min(...lo) }, { lat: Math.max(...la), lon: Math.max(...lo) }) / 70);
  // Tout ce qui tourne autour d'une étape devient l'étape elle-même, une seule fois
  const near = Math.max(45, tol * 2.5), met = new Set(), via = [];
  for (const q of p) {
    let s = null; for (const c of stops) { const d = dist(c, q); if (d <= near && (!s || d < dist(s, q))) s = c; }
    if (!s) via.push(q); else if (!met.has(s)) { met.add(s); via.push({ lat: s.lat, lon: s.lon, stop: true }); }
  }
  p = via; if (p.length < 3) return p;
  const end = p.at(-1), far = [p[0]]; for (const q of p) if (q !== p[0] && (q.stop || dist(far.at(-1), q) >= tol)) far.push(q);
  if (far.at(-1) !== end && dist(far.at(-1), end) > 1) far.push(end);
  const cut = []; // on saute d'un coup jusqu'au dernier retour au même endroit après un petit détour
  for (let i = 0; i < far.length; i++) {
    cut.push(far[i]); let len = 0, to = i;
    for (let j = i + 1; j < far.length; j++) { len += dist(far[j - 1], far[j]); if (len > tol * 14 || far[j - 1].stop && j - 1 > i) break; if (j > i + 1 && dist(far[i], far[j]) < tol * 1.5) to = j; }
    i = to;
  }
  if (cut.at(-1) !== far.at(-1)) cut.push(far.at(-1));
  const k = Math.cos(p[0].lat * Math.PI / 180), xy = q => [q.lon * k * 111320, q.lat * 111320];
  const dp = (a, b) => { // Douglas-Peucker
    const [ax, ay] = xy(cut[a]), [bx, by] = xy(cut[b]), l2 = (bx - ax) ** 2 + (by - ay) ** 2; let m = 0, mi = 0;
    for (let i = a + 1; i < b; i++) { const [x, y] = xy(cut[i]), t = l2 ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l2)) : 0, d = Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)); if (d > m) { m = d; mi = i; } }
    return m > tol * 0.8 ? [...dp(a, mi), ...dp(mi, b)] : [cut[b]];
  };
  if (cut.length < 3) return cut;
  const out = [cut[0]]; let a = 0; // les étapes sont toujours conservées
  for (let i = 1; i < cut.length; i++) if (cut[i].stop || i === cut.length - 1) { out.push(...dp(a, i)); a = i; }
  return out;
}
// Courbe continue passant par les points (coordonnées image), au format SVG
export function smoothPath(p) {
  if (p.length < 2) return '';
  const n = v => v.toFixed(1); let d = `M${n(p[0][0])} ${n(p[0][1])}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
    d += `C${n(b[0] + (c[0] - a[0]) / 8)} ${n(b[1] + (c[1] - a[1]) / 8)} ${n(c[0] - (e[0] - b[0]) / 8)} ${n(c[1] - (e[1] - b[1]) / 8)} ${n(c[0])} ${n(c[1])}`;
  }
  return d;
}
// Choix des étapes du film. Courte : 7 étapes réparties sur toute la balade, 2 photos chacune. Complète : tout, dans la limite de 20 étapes et 80 photos
export function filmPlan(steps, full) {
  const placed = steps.filter(s => s.lat != null), pics = placed.filter(s => s.photos.length), even = (l, n) => l.length <= n ? l : Array.from({ length: n }, (_, i) => l[Math.round(i * (l.length - 1) / Math.max(1, n - 1))]);
  const top = full ? 20 : 7, few = full ? 20 : 5, some = new Set(even(pics, top)); if (some.size < few) even(placed.filter(s => !s.photos.length), few - some.size).forEach(s => some.add(s));
  const list = placed.filter(s => some.has(s)), count = m => list.reduce((n, s) => n + Math.min(m, s.photos.length), 0); let max = full ? Math.max(1, ...list.map(s => s.photos.length)) : 2; while (max > 1 && count(max) > 80) max--;
  return { list, max, pics: count(max) };
}
// Chemin du film : trajet régulier passant par chaque étape. line : [[x, y]], stops : [{ x, y, late }] (late : ajoutée après coup)
export function filmRoute(line, stops, snap = 40) {
  const src = line.length ? line : stops.map(s => [s.x, s.y]), p = [src[0]];
  for (let i = 1; i < src.length; i++) { const [a, b] = [src[i - 1], src[i]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 10)); for (let k = 1; k <= n; k++) p.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
  let from = 0;
  const hit = stops.map((s, n) => {
    let best = Infinity, bi = s.late ? 0 : from;
    for (let i = bi; i < p.length; i++) { const d = Math.hypot(p[i][0] - s.x, p[i][1] - s.y); if (d < best - 0.01) { best = d; bi = i; } if (!s.late && best < 25 && d > best + 160) break; }
    if (!s.late) from = bi; return { n, i: bi, far: best > snap };
  }).sort((a, b) => a.i - b.i || a.n - b.n);
  const path = [], at = []; let len = 0, k = 0;
  const push = q => { const o = path.at(-1); if (o) len += Math.hypot(q[0] - o[0], q[1] - o[1]); path.push(q); };
  p.forEach((q, i) => { push(q); for (; k < hit.length && hit[k].i === i; k++) { const h = hit[k], s = stops[h.n]; if (h.far) push([s.x, s.y]); at.push({ n: h.n, at: len }); if (h.far) push(q); } });
  return { path, at };
}
// Résumé de secours, sans IA : le début du récit et son info insolite
export function shorten(text) {
  const ps = text.split(/\n+/).map(s => s.trim()).filter(Boolean), fun = ps.find(s => /^L.info insolite/i.test(s));
  const main = sentences(ps.filter(s => s !== fun).join(' '), true); let out = '';
  for (const s of main) { if (out && out.length + s.length > 320) break; out += (out ? ' ' : '') + s; }
  return { text: out, fun: fun ? fun.replace(/^L.info insolite\s*:?\s*/i, '') : '' };
}
