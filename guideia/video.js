// Fabrication du fichier vidéo sur le téléphone : musique composée ici, puis encodage.
const RATE = 48000, FPS = 30;
export const VW = 720, VH = 1280;

export const MUSICS = [['joyeuse', 'Joyeuse (ukulélé)'], ['route', 'Road movie (guitare)'], ['voyage', 'Voyage (accordéon)'], ['douce', 'Douce (piano)'], ['rythmee', 'Rythmée'], ['aucune', 'Juste les bruitages'], ['perso', 'Une musique de mon téléphone…']];
// Musiques originales, composées ici, avec un bruitage à chaque événement du film. own : morceau choisi par l'utilisateur
export function music(T, events, style = 'joyeuse', own = null) {
  const out = new Float32Array(Math.ceil(RATE * T)), hz = m => 440 * 2 ** ((m - 69) / 12), memo = new Map(), PI2 = 2 * Math.PI;
  const wave = (key, d, f) => { if (!memo.has(key)) { const b = new Float32Array(Math.floor(RATE * d)); for (let i = 0; i < b.length; i++) b[i] = f(i / RATE); memo.set(key, b); } return memo.get(key); };
  const add = (t, b, g) => { const o = Math.floor(t * RATE); for (let i = 0; i < b.length && o + i < out.length; i++) out[o + i] += b[i] * g; };
  const pluck = (m, d = 0.9, soft = 4) => wave(`p${m}/${d}/${soft}`, d, t => { let v = 0; for (let k = 1; k < 7; k++) v += Math.sin(PI2 * hz(m) * k * t) * Math.exp(-t * (soft + 2.6 * k)) / k ** 1.25; return v * Math.min(1, t * 400) * Math.min(1, (d - t) * 60); });
  const whistle = (m, d) => wave(`w${m}/${d}`, d, t => Math.sin(PI2 * hz(m) * t - 0.006 * hz(m) / 5.5 * Math.cos(PI2 * 5.5 * t)) * Math.min(1, t * 25) * Math.min(1, (d - t) * 14));
  const reed = (m, d) => wave(`r${m}/${d}`, d, t => { let v = 0; for (let k = 1; k < 8; k++) v += (Math.sin(PI2 * hz(m) * k * t) + Math.sin(PI2 * hz(m) * 1.006 * k * t)) / (2 * k ** 1.1) * (k % 2 ? 1 : 0.6); return v * Math.min(1, t * 30) * Math.min(1, (d - t) * 18); });
  const tick = d => wave('t' + d, d, t => (Math.random() * 2 - 1) * 1.6 * Math.exp(-t * 90)), clap = wave('c', 0.16, t => (Math.random() * 2 - 1) * Math.exp(-t * 32)), kick = wave('k', 0.16, t => Math.sin(PI2 * (55 * t + 25 * (1 - Math.exp(-t * 30)) / 6)) * Math.exp(-t * 18));
  // corde de guitare (Karplus-Strong) : une secousse qui tourne dans une ligne à retard et s'amortit
  const string = (m, d, bright = 0.6, hold = 0.997) => wave(`g${m}/${d}/${bright}/${hold}`, d, (() => {
    const D = RATE / hz(m) - 0.5, n0 = Math.floor(D), fr = D - n0, L = n0 + 3, y = new Float32Array(L), burst = new Float32Array(n0 + 1), pos = Math.floor(n0 * 0.18); let p = 0, n = 0, seed = m * 7919 + 1;
    for (let i = 0; i <= n0; i++) { seed = (seed * 16807) % 2147483647; p += bright * (seed / 1073741823.5 - 1 - p); burst[i] = p; }
    return t => { const at = k => y[(n - k + L * 4) % L], a = at(n0) * (1 - fr) + at(n0 + 1) * fr, b = at(n0 + 1) * (1 - fr) + at(n0 + 2) * fr;
      const v = hold * (a + b) / 2 + (n <= n0 ? burst[n] - (n >= pos ? burst[n - pos] : 0) : 0); y[n % L] = v; n++; return v * Math.min(1, (d - t) * 40); };
  })());
  // beats par mesure, durée du temps, accompagnement d'une mesure, mélodie (4 mesures), accord final
  const play = (beats, b, bar4, voice, tune, rest, last) => { let bar = 0; for (; bar * beats * b < T - 1.6; bar++) { const t0 = bar * beats * b; bar4(t0, bar, b); if (bar && !rest(bar)) for (const [q, m, d] of tune[bar % tune.length]) voice(t0 + q * b, m, d * b); } last.forEach((m, j) => add(bar * beats * b + j * 0.03, pluck(m, 1.6), 0.2)); };
  if (own) { // en boucle si le film est plus long
    let top = 0; for (const v of own) top = Math.max(top, Math.abs(v)); const g = 0.75 / (top || 1); for (let i = 0; i < out.length; i++) out[i] = own[i % own.length] * g;
  } else if (style === 'joyeuse') {
    const c = [[48, [60, 64, 67, 72]], [55, [59, 62, 67, 71]], [57, [60, 64, 69, 72]], [53, [60, 65, 69, 72]]];
    play(4, 60 / 116, (t, n, b) => { const [bass, ch] = c[n % 4]; add(t, pluck(bass, 0.8), 0.3); add(t + 2 * b, pluck(bass - 5, 0.8), 0.3); add(t, kick, 0.35); add(t + 2 * b, kick, 0.35);
      for (const q of [0, 1, 1.5, 2.5, 3, 3.5]) ch.forEach((m, j) => add(t + q * b + j * 0.011, pluck(m, 0.6), q % 1 ? 0.085 : 0.11));
      for (let q = 0; q < 4; q++) add(t + (q + 0.5) * b, tick(0.05), 0.05); add(t + b, tick(0.09), 0.13); add(t + 3 * b, tick(0.09), 0.13); },
    (t, m, d) => add(t, whistle(m, d * 0.95), 0.1), [[[0, 76, 1], [1, 79, 0.5], [1.5, 76, 0.5], [2, 72, 1.5]], [[0, 74, 1], [1, 79, 0.5], [1.5, 74, 0.5], [2, 71, 1.5]], [[0, 72, 1], [1, 76, 0.5], [1.5, 81, 0.5], [2, 79, 1.5]], [[0, 77, 0.5], [0.5, 76, 0.5], [1, 74, 1], [2, 72, 1.5]]], n => (n >> 2) % 3 === 2, [48, 60, 64, 67, 72, 76]);
  } else if (style === 'route') { // route de nuit, guitare qui claque et batterie en train
    const Em = [40, [52, 55, 59, 64]], G = [43, [55, 59, 62, 67]], A = [45, [57, 61, 64, 69]], C = [48, [55, 60, 64, 67]], D = [50, [57, 62, 66, 69]], B = [47, [57, 59, 63, 66]], c = [Em, Em, G, G, A, C, D, Em, C, G, D, Em, C, G, B, Em];
    const snare = wave('sn', 0.13, t => ((Math.random() * 2 - 1) * 0.8 + Math.sin(PI2 * 190 * t) * 0.5) * Math.exp(-t * 34)), brush = wave('br', 0.05, t => (Math.random() * 2 - 1) * Math.exp(-t * 80));
    const strum = (t, ch, g, d, up) => (up ? [...ch].reverse() : ch).forEach((m, j) => add(t + j * 0.009, string(m, d, 0.5, d < 0.3 ? 0.975 : 0.994), g));
    const lead = (t, m, d) => { const n = string(m, Math.max(0.5, Math.min(1.8, d + 0.25)), 0.6, 0.998); add(t, n, 0.62); add(t + 0.005, string(m + 12, 0.5, 0.6, 0.99), 0.16); add(t + 0.13, n, 0.17); add(t + 0.26, n, 0.06); }; // écho court
    play(4, 60 / 138, (t, n, b) => { const [bass, ch] = c[n % 16], five = bass > 46 ? bass - 5 : bass + 7;
      [bass, five, bass, five].forEach((m, q) => q % 2 && n % 4 !== 3 ? 0 : add(t + q * b, string(m, 0.6, 0.35, 0.996), 0.55)); add(t + 2 * b, string(five, 0.6, 0.35, 0.996), 0.35);
      strum(t, ch, 0.17, 0.9); strum(t + b, ch, 0.15, 0.16); strum(t + 1.5 * b, ch, 0.13, 0.4, 1); strum(t + 2.5 * b, ch, 0.13, 0.4, 1); strum(t + 3 * b, ch, 0.16, 0.16); strum(t + 3.5 * b, ch, 0.13, 0.3, 1);
      if (n < 1) return; add(t, kick, 0.5); add(t + 2 * b, kick, 0.5); add(t + 1.5 * b, kick, 0.25);
      for (let q = 0; q < 16; q++) q % 8 === 4 ? add(t + q * b / 4, snare, 0.3) : add(t + q * b / 4, brush, q % 4 === 2 ? 0.1 : 0.045);
      if (n % 8 === 7) for (const q of [3, 3.25, 3.5, 3.75]) add(t + q * b, snare, 0.1 + (q - 3) * 0.2); },
    lead, [
      [[0, 52, 0.5], [0.5, 55, 0.5], [1, 57, 1], [2.5, 55, 0.5], [3, 52, 1]], [[0, 50, 0.5], [0.5, 52, 2.5]], [[0, 55, 0.5], [0.5, 57, 0.5], [1, 59, 1], [2.5, 62, 0.5], [3, 59, 1]], [[0, 57, 0.5], [0.5, 55, 2.5]],
      [[0, 57, 0.5], [0.5, 61, 0.5], [1, 64, 1], [2.5, 61, 0.5], [3, 57, 1]], [[0, 55, 1], [1, 60, 0.5], [1.5, 59, 0.5], [2, 55, 2]], [[0, 57, 0.5], [0.5, 54, 0.5], [1, 50, 1], [2, 54, 0.5], [2.5, 57, 1.5]], [[0, 52, 3]],
      [[0, 67, 1.5], [1.5, 64, 0.5], [2, 60, 2]], [[0, 62, 1.5], [1.5, 67, 0.5], [2, 71, 2]], [[0, 69, 1], [1, 66, 1], [2, 62, 2]], [[0, 64, 3]],
      [[0, 64, 0.5], [0.5, 67, 0.5], [1, 72, 2], [3, 71, 1]], [[0, 67, 3]], [[0, 66, 1], [1, 63, 1], [2, 59, 1], [3, 63, 1]], [[0, 64, 1.5], [1.5, 59, 0.5], [2, 52, 2]]], n => n < 2, [40, 52, 59, 64, 67, 71, 76]);
  } else if (style === 'voyage') { // valse
    const c = [[45, [57, 60, 64]], [50, [57, 62, 65]], [52, [56, 59, 64]], [45, [57, 60, 64]], [53, [57, 60, 65]], [48, [55, 60, 64]], [52, [56, 59, 62]], [45, [57, 60, 64]]];
    play(3, 60 / 168, (t, n, b) => { const [bass, ch] = c[n % 8]; add(t, pluck(bass, 0.9), 0.4); add(t, kick, 0.2); for (const q of [1, 2]) { ch.forEach(m => add(t + q * b, reed(m, b * 0.5), 0.045)); add(t + q * b, tick(0.05), 0.05); } },
      (t, m, d) => add(t, reed(m, d * 0.95), 0.11), [[[0, 76, 1.5], [1.5, 74, 0.5], [2, 72, 1]], [[0, 74, 2], [2, 77, 1]], [[0, 76, 1], [1, 74, 1], [2, 71, 1]], [[0, 72, 2.5]], [[0, 72, 1], [1, 77, 1], [2, 81, 1]], [[0, 79, 2], [2, 76, 1]], [[0, 74, 1], [1, 71, 1], [2, 68, 1]], [[0, 69, 2.6]]], n => (n >> 3) % 3 === 2, [45, 57, 60, 64, 69]);
  } else if (style === 'douce') {
    const c = [[48, [60, 64, 67, 71]], [45, [60, 64, 67, 72]], [53, [60, 65, 69, 72]], [43, [59, 62, 67, 74]]];
    play(4, 60 / 76, (t, n, b) => { const [bass, ch] = c[n % 4]; add(t, pluck(bass, 3, 0.4), 0.32); [0, 1, 2, 3, 2, 1, 2, 1].forEach((k, q) => add(t + q * b / 2, pluck(ch[k], 1.8, 0.9), 0.13)); },
      (t, m, d) => add(t, pluck(m, Math.max(1.6, d), 0.6), 0.2), [[[0, 79, 2], [2, 76, 2]], [[0, 72, 1], [1, 74, 1], [2, 76, 2]], [[0, 81, 2], [2, 79, 1], [3, 77, 1]], [[0, 74, 3]]], n => (n >> 2) % 3 === 2, [48, 60, 64, 67, 72]);
  } else if (style === 'rythmee') {
    const c = [[45, [60, 64, 69]], [41, [60, 65, 69]], [48, [60, 64, 67]], [43, [59, 62, 67]]];
    play(4, 60 / 122, (t, n, b) => { const [bass, ch] = c[n % 4]; for (let q = 0; q < 4; q++) { add(t + q * b, kick, 0.5); add(t + (q + 0.5) * b, tick(0.05), 0.1); } add(t + b, clap, 0.2); add(t + 3 * b, clap, 0.2);
      for (const q of [0, 0.75, 1.5, 2.5, 3.25]) add(t + q * b, pluck(bass - (q === 2.5 ? 0 : 12) + 12, 0.35), 0.36); for (const q of [0.5, 1.5, 2.5, 3.5]) ch.forEach(m => add(t + q * b, pluck(m + 12, 0.25, 9), 0.09)); },
    (t, m, d) => add(t, reed(m, d * 0.8), 0.085), [[[0, 76, 0.5], [0.75, 76, 0.5], [1.5, 79, 0.5], [2, 81, 1]], [[0, 81, 0.5], [0.75, 79, 0.5], [1.5, 77, 0.5], [2, 76, 1]], [[0, 79, 0.5], [0.75, 76, 0.5], [1.5, 74, 0.5], [2, 72, 1]], [[0, 74, 0.5], [0.75, 76, 0.5], [1.5, 74, 0.5], [2, 71, 1]]], n => (n >> 2) % 3 === 2, [45, 57, 60, 64, 69]);
  }
  for (let i = 0; i < out.length; i++) out[i] *= Math.min(1, Math.max(0, (T - i / RATE) / (own ? 2 : 0.8)));
  for (const [k, t] of events) {
    if (k === 'pop') add(t, wave('pop', 0.11, u => Math.sin(PI2 * (260 * u + 2600 * u * u)) * Math.exp(-u * 24)), 0.4);
    if (k === 'ding') for (const m of [84, 91]) add(t, pluck(m, 0.8), 0.13);
    if (k === 'tada') [72, 76, 79, 84].forEach((m, j) => add(t + j * 0.09, pluck(m, 1.2), 0.22));
  }
  let top = 0; for (let i = 0; i < out.length; i++) { out[i] = Math.tanh(out[i] * 1.1); top = Math.max(top, Math.abs(out[i])); }
  const g = Math.min(3, 0.8 / (top || 1)); for (let i = 0; i < out.length; i++) out[i] *= g;
  return out;
}
// Morceau du téléphone : 4 minutes au plus, en mono
export async function readMusic(file) {
  const O = window.OfflineAudioContext || window.webkitOfflineAudioContext, a = await new O(1, 1, RATE).decodeAudioData(await file.arrayBuffer()), n = Math.min(a.length, RATE * 240), out = new Float32Array(n);
  for (let c = 0; c < a.numberOfChannels; c++) { const d = a.getChannelData(c); for (let i = 0; i < n; i++) out[i] += d[i] / a.numberOfChannels; }
  if (!n) throw new Error('vide'); return out;
}
export function wav(s) { // pour l'écoute d'un extrait
  const v = new DataView(new ArrayBuffer(44 + s.length * 2)), w = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + s.length * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, RATE, true); v.setUint32(28, RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, s.length * 2, true);
  for (let i = 0; i < s.length; i++) v.setInt16(44 + i * 2, s[i] * 32767, true); return new Blob([v], { type: 'audio/wav' });
}

// Son AAC, lu partout : encodeur fourni avec l'application, car celui des téléphones manque ou reste muet
async function aacTrack(sound, signal) {
  const w = new Worker(new URL('./vendor/aac.worker.js', import.meta.url)), wait = new Map(); let id = 0, fail = null;
  const drop = e => { fail = e; for (const p of wait.values()) p.ko(e); wait.clear(); };
  w.onmessage = ({ data: m }) => { const p = wait.get(m.id); wait.delete(m.id); m.success ? p?.ok(m.data) : p?.ko(m.error || new Error('Son illisible.')); };
  w.onerror = e => drop(new Error(e.message || 'Encodeur de son indisponible.'));
  const timer = setTimeout(() => drop(new Error('Encodeur de son trop lent.')), 60000);
  const ask = (type, data, move = []) => new Promise((ok, ko) => { if (fail) return ko(fail); wait.set(++id, { ok, ko }); w.postMessage({ id, command: { type, data } }, move); });
  try {
    const { ctx, frameSize, extradata } = await ask('init', { numberOfChannels: 1, sampleRate: RATE, bitrate: 128000 }), jobs = [];
    for (let i = 0; i < sound.length; i += frameSize) { const d = new Float32Array(frameSize); d.set(sound.subarray(i, i + frameSize)); jobs.push(ask('encode', { ctx, audioData: d.buffer, timestamp: i }, [d.buffer])); }
    jobs.push(ask('flush', { ctx })); const packets = (await Promise.all(jobs)).flatMap(r => r.packets); stopIf(signal);
    if (!packets.length) throw new Error('Son vide.');
    return { packets, meta: { decoderConfig: { codec: 'mp4a.40.2', numberOfChannels: 1, sampleRate: RATE, description: new Uint8Array(extradata) } } };
  } finally { clearTimeout(timer); w.terminate(); }
}

const canEncode = async (E, list) => { if (E) for (const c of list) try { if ((await E.isConfigSupported(c)).supported) return c; } catch {} return null; };
const stopIf = signal => { if (signal?.aborted) throw new DOMException('Annulé', 'AbortError'); };

// Image par image, plus vite que la lecture
async function fast(film, canvas, sound, vcfg, acfg, progress, signal, aac) {
  const { Muxer, ArrayBufferTarget } = await import('./vendor/mp4-muxer.js'), x = canvas.getContext('2d', { alpha: false }), target = new ArrayBufferTarget(); let bad = null;
  const mux = new Muxer({ target, fastStart: 'in-memory', video: { codec: vcfg.codec.startsWith('avc') ? 'avc' : 'vp9', width: VW, height: VH, frameRate: FPS }, ...((aac || acfg) && { audio: { codec: acfg?.codec === 'opus' ? 'opus' : 'aac', numberOfChannels: 1, sampleRate: RATE } }) });
  const v = new VideoEncoder({ output: (c, m) => mux.addVideoChunk(c, m), error: e => bad = e }); let a = null;
  try {
    v.configure(vcfg); const n = Math.floor(film.T * FPS);
    for (let i = 0; i < n; i++) {
      stopIf(signal); if (bad) throw bad;
      film.draw(x, i / FPS, VW / 1080);
      const f = new VideoFrame(canvas, { timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) }); v.encode(f, { keyFrame: i % 60 === 0 }); f.close();
      const t0 = performance.now(); while (v.encodeQueueSize > 3 && !bad) { if (performance.now() - t0 > 15000) throw new Error('Le téléphone ne répond plus.'); await new Promise(r => setTimeout(r, 4)); }
      if (i % 5 === 0) { progress(i / n); await new Promise(r => setTimeout(r)); } // laisse respirer l'écran
    }
    await v.flush();
    if (aac) { const t0 = aac.packets[0].pts; aac.packets.forEach((p, i) => mux.addAudioChunkRaw(new Uint8Array(p.encodedData), 'key', (p.pts - t0) / RATE * 1e6, p.duration / RATE * 1e6, i ? undefined : aac.meta)); }
    else if (acfg) {
      a = new AudioEncoder({ output: (c, m) => mux.addAudioChunk(c, m), error: e => bad = e }); a.configure(acfg);
      for (let i = 0; i < sound.length; i += 4800) { const d = sound.slice(i, i + 4800), q = new AudioData({ format: 'f32-planar', sampleRate: RATE, numberOfFrames: d.length, numberOfChannels: 1, timestamp: Math.round(i / RATE * 1e6), data: d }); a.encode(q); q.close(); }
      await a.flush();
    }
    if (bad) throw bad;
    mux.finalize(); return new Blob([target.buffer], { type: 'video/mp4' });
  } finally { for (const e of [v, a]) if (e && e.state !== 'closed') e.close(); }
}

// Enregistrement en direct : dure le temps du film, pour les téléphones sans encodeur de son
async function live(film, canvas, sound, type, audio, progress, signal) {
  const x = canvas.getContext('2d', { alpha: false }); film.draw(x, 0, VW / 1080);
  await audio.resume(); const stream = canvas.captureStream(FPS), dest = audio.createMediaStreamDestination(), src = audio.createBufferSource(), buf = audio.createBuffer(1, sound.length, RATE);
  buf.copyToChannel(sound, 0); src.buffer = buf; src.connect(dest); stream.addTrack(dest.stream.getAudioTracks()[0]);
  const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 3e6, audioBitsPerSecond: 128000 }), parts = []; rec.ondataavailable = e => e.data.size && parts.push(e.data);
  try {
    const done = new Promise((ok, ko) => { rec.onstop = ok; rec.onerror = e => ko(e.error || new Error('Enregistrement impossible.')); });
    done.catch(() => {}); rec.start(); src.start(); const t0 = performance.now();
    await new Promise((ok, ko) => { const step = () => { if (signal?.aborted) return ko(new DOMException('Annulé', 'AbortError')); if (document.hidden) return ko(new Error('Gardez GuideIA à l’écran pendant la création de la vidéo.')); const t = (performance.now() - t0) / 1000; film.draw(x, t, VW / 1080); progress(t / film.T); t >= film.T ? ok() : requestAnimationFrame(step); }; step(); });
    rec.stop(); await done; if (!parts.length) throw new Error('Enregistrement vide.'); return new Blob(parts, { type: type.split(';')[0] });
  } finally { if (rec.state !== 'inactive') rec.stop(); stream.getTracks().forEach(t => t.stop()); }
}

// audio : AudioContext créé pendant l'appui sur le bouton (exigé par l'iPhone)
export async function record(film, audio, progress, signal, style, own) {
  const canvas = document.createElement('canvas'); canvas.width = VW; canvas.height = VH; const sound = music(film.T, film.events, style, own);
  const base = /* sous 16 Mo, limite de WhatsApp */ { width: VW, height: VH, bitrate: Math.round(Math.max(8e5, Math.min(2e6, 12.5e6 * 8 / film.T))), framerate: FPS }, vcfg = await canEncode(window.VideoEncoder, ['avc1.4d0028', 'avc1.42001f', 'vp09.00.31.08'].map(codec => ({ codec, ...base })));
  const sounds = l => canEncode(window.AudioEncoder, l.map(codec => ({ codec, sampleRate: RATE, numberOfChannels: 1, bitrate: 128000 }))), track = vcfg && await aacTrack(sound, signal).catch(e => { if (e.name === 'AbortError') throw e; console.warn('Son :', e.message); return null; }), aac = track ? null : await sounds(['mp4a.40.2']);
  const type = window.MediaRecorder && audio && HTMLCanvasElement.prototype.captureStream && ['video/mp4', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t));
  const ways = [vcfg && (track || aac) && (() => fast(film, canvas, sound, vcfg, aac, progress, signal, track)), type === 'video/mp4' && (() => live(film, canvas, sound, type, audio, progress, signal)),
    vcfg && (async () => { film.mute = true; return fast(film, canvas, sound, vcfg, await sounds(['opus']), progress, signal); }), type && type !== 'video/mp4' && (() => live(film, canvas, sound, type, audio, progress, signal))].filter(Boolean);
  let last = new Error('Ce téléphone ne sait pas fabriquer de vidéo.');
  for (const way of ways) try { return await way(); } catch (e) { if (e.name === 'AbortError' || document.hidden) throw e; console.warn('Vidéo, autre méthode :', e.message); last = e; }
  throw last;
}
