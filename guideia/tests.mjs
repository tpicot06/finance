// node guideia/tests.mjs
import assert from 'node:assert/strict';
import { dist, toPois, order, pathLen, buildCircuits, nearby, sentences, chunks, speakable, rankVoices, customCircuit, journal, frame, spread, turn, mercator, simplifyTrack, smoothPath, shorten, filmRoute, filmPlan } from './lib.js';
const pg = (pageid, title, description, lat, lon, length = 9000) => ({ pageid, title, description, length, coordinates: [{ lat, lon }] });
const pages = [
  pg(1, 'La Rochelle', 'ville et commune française du département de la Charente-Maritime', 46.16, -1.151, 200000),
  pg(2, 'Tour de la Chaîne', 'tour à La Rochelle', 46.1557, -1.1527, 54000), pg(3, 'Canton de la Rochelle-1', 'canton français', 46.16, -1.15, 22000),
  pg(4, 'Siège de La Rochelle (1573)', 'siège (1573)', 46.16, -1.15), pg(5, 'Rue Saint-Nicolas (La Rochelle)', 'rue à La Rochelle, en France', 46.157, -1.148),
  pg(6, 'Église Saint-Sauveur de La Rochelle', 'église située en Charente-Maritime', 46.158, -1.151, 36000), pg(2, 'Tour de la Chaîne', 'doublon', 46.1557, -1.1527),
  { pageid: 7, title: 'Sans coordonnées' }, pg(8, 'Hôtel de ville de La Rochelle', 'mairie', 46.1597, -1.1513, 72000)];
const walk = toPois(pages, 'pied');
assert.deepEqual(walk.map(p => p.id), [8, 2, 6, 5]);
assert(toPois(pages, 'voiture').some(p => p.id === 1), 'les communes comptent en voiture');
assert(Math.abs(dist({ lat: 46, lon: -1 }, { lat: 47, lon: -1 }) - 111195) < 50);
const line = [3, 0, 4, 1, 2].map(i => ({ id: i, lat: 46 + i / 100, lon: -1 })), o = order(line, { lat: 45.9, lon: -1 });
assert.deepEqual(o.map(p => p.id), [0, 1, 2, 3, 4]); assert(pathLen(o) < pathLen(line)); assert.equal(order(line, null).length, 5);
assert(buildCircuits(walk, null).length >= 1); assert.deepEqual(buildCircuits([], null), []);
const me = { lat: 46.1557, lon: -1.1527, acc: 10 };
assert.equal(nearby(me, walk, new Set(), 'pied').id, 2); assert.equal(nearby(me, walk, new Set([2]), 'pied'), null); assert.equal(nearby(me, walk, new Set([2]), 'voiture').id, 6 );
assert.deepEqual(sentences('Voici M. Dupont. Il arri', false), ['Voici M. Dupont.']); assert.deepEqual(sentences('Un. Deux', true), ['Un.', 'Deux']);
const long = 'Une phrase assez banale pour ce test. '.repeat(12), full = chunks(long, true);
for (let i = 0; i < long.length; i += 7) chunks(long.slice(0, i), false).forEach((c, k) => assert.equal(c, full[k])); // les morceaux déjà lus ne changent pas
assert.equal(full.join(' '), long.trim());
assert.equal(speakable('La tour (en latin turris) date de 1345[2], dit-on.'), 'La tour date de 1345, dit-on.');
const v = (name, lang = 'fr-FR') => ({ name, lang, voiceURI: name });
assert.deepEqual(rankVoices([v('Eddy'), v('Amélie', 'fr-CA'), v('Samantha', 'en-US'), v('Thomas'), v('Audrey (premium)')]).map(x => x.name), ['Audrey (premium)', 'Thomas', 'Amélie', 'Eddy']);
const cc = customCircuit(JSON.stringify({ name: 'Test', intro: '', stops: [{ id: 2, why: 'a' }, { id: 999, why: 'inventé' }, { id: 6, why: 'b' }, { id: 2, why: 'doublon' }] }), walk);
assert.deepEqual(cc.stops.map(p => p.id).sort(), [2, 6]); assert.equal(cc.stops.find(p => p.id === 2).why, 'a');
assert.equal(customCircuit('{"stops":[{"id":999}]}', walk), null); assert.equal(customCircuit('pas du json', walk), null); assert.equal(customCircuit('null', walk), null);
{ // vidéo courte : début et fin gardés ; complète : tout
  const st = Array.from({ length: 12 }, (_, i) => ({ lat: 1, title: i, photos: Array(i % 2 ? 4 : 9) })), c = filmPlan(st, false), f = filmPlan(st, true);
  if (c.list.length !== 7 || c.list[0].title !== 0 || c.list.at(-1).title !== 11 || c.pics !== 14) throw new Error('vidéo courte');
  if (f.list.length !== 12 || f.pics !== 78) throw new Error('vidéo complète : ' + f.pics);
  const p = filmPlan([{ lat: 1, photos: [] }, { photos: [1] }], false); if (p.list.length !== 1 || p.pics !== 0) throw new Error('vidéo sans photo');
}
{ // chemin du film : aller-retour, étape à l'écart, étape ajoutée après coup
  const r = filmRoute([[0, 0], [400, 0], [0, 0]], [{ x: 0, y: 0 }, { x: 400, y: 5 }, { x: 100, y: 90 }, { x: 200, y: 0, late: true }]);
  const got = r.at.map(a => a.n + ':' + Math.round(a.at)).join(); if (got !== '0:0,3:200,1:400,2:790') throw new Error('chemin du film : ' + got);
  if (!r.path.some(p => p[0] === 100 && p[1] === 90)) throw new Error('étape à l’écart non atteinte');
  const one = filmRoute([], [{ x: 5, y: 5 }]); if (one.at[0].at !== 0 || one.path.length !== 1) throw new Error('film à une étape');
}
{ // une photo rattachée à la main va à l'endroit choisi, même si un autre est plus près
  const v = [{ title: 'A', lat: 46.1557, lon: -1.1527, t: 1, text: 'x' }, { title: 'B', lat: 46.1560, lon: -1.1527, t: 2, text: 'y' }];
  const r = journal(v, [{ id: 9, lat: 46.1557, lon: -1.1527, on: 'B' }, { id: 10, lat: 46.1558, lon: -1.1527, on: 'C' }, { id: 11, lat: 46.1558, lon: -1.1527, on: 'C' }]);
  if (r.map(s => s.title + s.photos.length).join() !== 'A0,B1,C2') throw new Error('photos rattachées : ' + r.map(s => s.title + s.photos.length));
}
const js = journal([{ title: 'Tour', lat: 46.1557, lon: -1.1527, t: 100, text: 'x' }, { title: 'Tour', lat: 46.1558, lon: -1.1527, t: 120, text: 'y' }], [{ id: 150, lat: 46.1558, lon: -1.1527 }, { id: 50, lat: 46.17, lon: -1.16 }, { id: 60, lat: 46.17, lon: -1.16 }, { id: 200 }]);
assert.deepEqual(js.map(s => [s.title, s.photos.length]), [['En chemin', 2], ['Tour', 1], ['Sans position', 1]]);
const bx = { x: 100, y: 200, w: 800, h: 900 }, fr = frame([{ lat: 46.15, lon: -1.16 }, { lat: 46.17, lon: -1.14 }], bx);
for (const [a, b] of [[46.15, -1.16], [46.17, -1.14]]) { const [px, py] = fr.at(a, b); assert(px >= 99 && px <= 901 && py >= 199 && py <= 1101); }
const [mx] = mercator(46.15, -1.16, fr.z); assert(Math.abs(mx / 256 * fr.tile + fr.ox - fr.at(46.15, -1.16)[0]) < 0.01, 'tuiles et trajet alignés');
assert.equal(frame([{ lat: 46, lon: -1 }], bx).z, 17);
const sp = spread(Array(8).fill([500, 600]), 200, { x: 24, y: 200, w: 1032, h: 1090 });
sp.forEach((a, i) => sp.forEach((b, j) => assert(i === j || Math.abs(a[0] - b[0]) >= 200 || Math.abs(a[1] - b[1]) >= 200, 'vignettes sans recouvrement')));
assert.equal(turn(359, 1), 361); assert.equal(turn(1, 359), -1); assert.equal(turn(720, 90), 810);
const walkT = []; let sd = 7; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647 - 0.5;
for (let i = 0; i <= 40; i++) walkT.push([46.15 + i * 0.0002, -1.15]);
for (let i = 0; i < 60; i++) walkT.push([46.158 + rnd() * 0.0004, -1.15 + rnd() * 0.0006]); // piétinement
for (let i = 1; i <= 40; i++) walkT.push([46.158, -1.15 + i * 0.0003]);
const sl = simplifyTrack(walkT); assert(sl.length >= 3 && sl.length <= 7, 'trajet simplifié : ' + sl.length);
assert(dist(sl[0], { lat: 46.15, lon: -1.15 }) < 1 && dist(sl.at(-1), { lat: 46.158, lon: -1.138 }) < 1);
const st = [{ lat: 46.158, lon: -1.15 }], s2 = simplifyTrack(walkT, st); assert(s2.length <= 5 && s2.some(q => q.stop), 'une étape, un passage : ' + s2.length);
assert.equal(simplifyTrack([]).length, 0); assert.equal(simplifyTrack([[1, 1], [1, 1], [1, 1]]).length >= 1, true); assert.match(smoothPath([[0, 0], [5, 5], [9, 0]]), /^M0\.0 0\.0C.*9\.0 0\.0$/);
assert.deepEqual(shorten('Un début. Une suite.\nL’info insolite : un trésor.'), { text: 'Un début. Une suite.', fun: 'un trésor.' });
const { buildPage } = await import('./souvenir.js');
const page = buildPage({ title: '<b>x', sub: '', intro: '', map: 'data:,', path: '', W: 10, H: 10, steps: [{ title: '"><script>', hour: '', text: '<img>', fun: '', photos: [], thumb: '', anchor: [1, 1], spot: [1, 1], size: 2 }] });
assert(!/<script|<b>x|<p><img>/.test(page), 'textes échappés'); assert(page.includes('href="#etape-1"') && page.includes('id="etape-1"'));
const { pack, unpack } = await import('./backup.js');
const saved = pack({ cfg: { key: 'sk-secret', cost: 1, count: 20 }, trips: [{ id: 1, title: 'Été', track: [], visits: [], photos: [7, 8] }], guides: [{ id: 'g', text: 'x' }], photos: [{ id: 7, blob: new Blob(['abc'], { type: 'image/jpeg' }) }, { id: 8, blob: new Blob(['de'], { type: 'image/jpeg' }) }] });
assert(!(await saved.text()).includes('sk-secret'), 'clé absente de la sauvegarde');
const again = await unpack(saved); assert.equal(await again.photos[0].blob.text() + await again.photos[1].blob.text(), 'abcde'); assert.equal(again.trips[0].title, 'Été'); assert.deepEqual(again.settings, { count: 20 });
await assert.rejects(unpack(saved.slice(0, saved.size - 1)), /incomplet/); await assert.rejects(unpack(new Blob(['bonjour'])), /pas une sauvegarde/);
console.log('ok');
