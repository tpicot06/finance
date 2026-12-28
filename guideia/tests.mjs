// node guideia/tests.mjs
import assert from 'node:assert/strict';
import { dist, toPois, order, pathLen, buildCircuits, nearby, sentences, chunks, speakable, rankVoices, customCircuit, journal, frame, spread, turn, mercator } from './lib.js';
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
const js = journal([{ title: 'Tour', lat: 46.1557, lon: -1.1527, t: 100, text: 'x' }, { title: 'Tour', lat: 46.1558, lon: -1.1527, t: 120, text: 'y' }], [{ id: 150, lat: 46.1558, lon: -1.1527 }, { id: 50, lat: 46.17, lon: -1.16 }, { id: 60, lat: 46.17, lon: -1.16 }, { id: 200 }]);
assert.deepEqual(js.map(s => [s.title, s.photos.length]), [['En chemin', 2], ['Tour', 1], ['Sans position', 1]]);
const bx = { x: 100, y: 200, w: 800, h: 900 }, fr = frame([{ lat: 46.15, lon: -1.16 }, { lat: 46.17, lon: -1.14 }], bx);
for (const [a, b] of [[46.15, -1.16], [46.17, -1.14]]) { const [px, py] = fr.at(a, b); assert(px >= 99 && px <= 901 && py >= 199 && py <= 1101); }
const [mx] = mercator(46.15, -1.16, fr.z); assert(Math.abs(mx / 256 * fr.tile + fr.ox - fr.at(46.15, -1.16)[0]) < 0.01, 'tuiles et trajet alignés');
assert.equal(frame([{ lat: 46, lon: -1 }], bx).z, 17);
const sp = spread(Array(8).fill([500, 600]), 200, { x: 24, y: 200, w: 1032, h: 1090 });
sp.forEach((a, i) => sp.forEach((b, j) => assert(i === j || Math.abs(a[0] - b[0]) >= 200 || Math.abs(a[1] - b[1]) >= 200, 'vignettes sans recouvrement')));
assert.equal(turn(359, 1), 361); assert.equal(turn(1, 359), -1); assert.equal(turn(720, 90), 810);
console.log('ok');
