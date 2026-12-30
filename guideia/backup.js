// Sauvegarde dans un seul fichier : 'GUIDEIA1', taille de l'en-tête, en-tête JSON, puis les photos à la suite
const MAGIC = 'GUIDEIA1';
export function pack({ cfg, trips, photos, guides }) {
  const { key, cost, calls, ...settings } = cfg; // la clé Claude n'est jamais dans le fichier
  const head = new TextEncoder().encode(JSON.stringify({ date: Date.now(), settings, trips, guides, photos: photos.map(({ blob, ...p }) => ({ ...p, size: blob.size, type: blob.type })) }));
  const n = new DataView(new ArrayBuffer(4)); n.setUint32(0, head.length);
  return new Blob([MAGIC, n.buffer, head, ...photos.map(p => p.blob)], { type: 'application/octet-stream' });
}
export async function unpack(file) {
  const bad = () => new Error('Ce fichier n’est pas une sauvegarde GuideIA, ou il est incomplet.');
  if (await file.slice(0, 8).text() !== MAGIC) throw bad();
  const n = new DataView(await file.slice(8, 12).arrayBuffer()).getUint32(0); let d, at = 12 + n;
  try { d = JSON.parse(await file.slice(12, at).text()); } catch { throw bad(); }
  const list = (k, ok) => { if (!Array.isArray(d[k]) || !d[k].every(x => x && x.id != null && ok(x))) throw bad(); return d[k]; };
  const trips = list('trips', t => typeof t.title === 'string' && [t.track, t.visits, t.photos].every(Array.isArray)), guides = list('guides', g => typeof g.text === 'string');
  const photos = list('photos', p => p.size >= 0).map(({ size, type, ...p }) => { const blob = file.slice(at, at += size, type === 'image/png' ? type : 'image/jpeg'); return { ...p, blob }; });
  if (at !== file.size) throw bad();
  const settings = { ...d.settings }; for (const k of ['key', 'cost', 'calls']) delete settings[k];
  return { date: d.date, settings, trips, guides, photos };
}
