// Page souvenir : un seul fichier HTML, sans JavaScript ni ressource externe,
// pour s'ouvrir partout (aperçu de Messages ou WhatsApp, hors connexion).
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const pc = (v, max) => (v / max * 100).toFixed(2) + '%';

// steps : { title, hour, text, fun, photos: [dataURL], thumb, anchor: [x, y] | null, spot: [x, y], size }
export function buildPage({ title, sub, intro, map, path, W, H, steps }) {
  const on = steps.map((s, i) => ({ ...s, n: i + 1 })).filter(s => s.anchor);
  return `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<style>
*{box-sizing:border-box}html{scroll-behavior:smooth}
body{margin:0;background:#fff;color:#10252e;font:18px/1.6 -apple-system,system-ui,"Segoe UI",Roboto,sans-serif}
header{padding:28px 20px 22px;background:#0d3b4f;color:#fff}header>*,main{max-width:720px;margin:0 auto}
h1{font-size:34px;line-height:1.1;letter-spacing:-.02em}header p{margin:6px auto 0;opacity:.85}
.map{position:relative;max-width:900px;margin:0 auto;background:#e6f1f4}
.map>img,.map>svg{display:block;width:100%;height:auto}.map>svg{position:absolute;inset:0}
.map a{position:absolute;transform:translate(-50%,-50%);display:block;color:#fff;text-decoration:none;font-weight:700}
.map a.n{border-radius:50%;background:#0d3b4f;border:2px solid #fff;box-shadow:0 2px 6px #0006;display:flex;align-items:center;justify-content:center;aspect-ratio:1;font-size:13px;line-height:1}
.map a.p{background:#c8401a}.map a::after{content:"";position:absolute;inset:-9px}
.strip{display:flex;gap:10px;max-width:900px;margin:0 auto;padding:14px 20px 4px;overflow-x:auto}
.strip a{position:relative;flex:none;width:72px;height:72px}.strip img{display:block;width:100%;height:100%;object-fit:cover;border-radius:12px}
.strip b{position:absolute;left:-6px;top:-6px;width:24px;height:24px;border-radius:50%;background:#c8401a;color:#fff;border:2px solid #fff;font-size:12px;line-height:20px;text-align:center}
.osm{position:absolute;right:0;bottom:0;padding:1px 7px;background:#ffffffd9;font-size:11px}
.tip{padding:10px 20px 0;margin:0;color:#526a74;font-size:15px;text-align:center}
main{padding:0 20px 48px}.intro{font-size:20px;margin:22px 0 8px}
section{padding:26px 0 8px;border-top:1px solid #d5e1e5;margin-top:20px}
h2{display:flex;gap:12px;align-items:flex-start;margin:0 0 4px;font-size:25px;line-height:1.2}
h2 i{flex:none;width:34px;height:34px;border-radius:50%;background:#0d3b4f;color:#fff;font:700 16px/34px system-ui;text-align:center}
time{color:#526a74;font-size:15px}section img{display:block;width:100%;height:auto;border-radius:14px;margin:12px 0}
.fun{padding:14px 16px;border-radius:14px;background:#fdeee8}.fun b{color:#a8340f}
.up{display:inline-block;padding:8px 0;color:#0d5c7d;font-size:16px}footer{padding:20px;text-align:center;color:#526a74;font-size:14px}
</style></head><body>
<header><h1>${esc(title)}</h1><p>${esc(sub)}</p></header>
<div class="map" id="carte"><img src="${map}" alt="Carte du trajet" width="${W}" height="${H}">
<svg viewBox="0 0 ${W} ${H}" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${path}" stroke="#fff" stroke-width="15"/><path d="${path}" stroke="#e4572e" stroke-width="8"/>${on.filter(s => Math.hypot(s.spot[0] - s.anchor[0], s.spot[1] - s.anchor[1]) > s.size / 3).map(s => `<path d="M${s.anchor[0].toFixed(1)} ${s.anchor[1].toFixed(1)}L${s.spot[0].toFixed(1)} ${s.spot[1].toFixed(1)}" stroke="#0d3b4f" stroke-width="4"/><circle cx="${s.anchor[0].toFixed(1)}" cy="${s.anchor[1].toFixed(1)}" r="10" fill="#0d3b4f" stroke="#fff" stroke-width="4"/>`).join('')}</svg>
${on.map(s => `<a class="n${s.thumb ? ' p' : ''}" href="#etape-${s.n}" title="${esc(s.title)}" style="left:${pc(s.spot[0], W)};top:${pc(s.spot[1], H)};width:${pc(s.size, W)}">${s.n}</a>`).join('\n')}
<span class="osm">© les contributeurs d’OpenStreetMap</span></div>
${steps.some(s => s.thumb) ? `<div class="strip">${steps.map((s, i) => s.thumb ? `<a href="#etape-${i + 1}"><img src="${s.thumb}" alt="${esc(s.title)}"><b>${i + 1}</b></a>` : '').join('')}</div>` : ''}
<p class="tip">Touchez un numéro ou une photo pour découvrir l’endroit.</p>
<main>${intro ? `<p class="intro">${esc(intro).replace(/\n+/g, '<br>')}</p>` : ''}
${steps.map((s, i) => `<section id="etape-${i + 1}"><h2><i>${i + 1}</i><span>${esc(s.title)}</span></h2><time>${esc(s.hour)}</time>
${s.photos.map(p => `<img src="${p}" alt="Photo, ${esc(s.title)}">`).join('')}
${s.text ? `<p>${esc(s.text)}</p>` : ''}${s.fun ? `<p class="fun"><b>L’info insolite.</b> ${esc(s.fun[0].toUpperCase() + s.fun.slice(1))}</p>` : ''}
<a class="up" href="#carte">↑ Retour à la carte</a></section>`).join('\n')}
</main><footer>Créé avec GuideIA. Textes d’après Wikipédia (CC BY-SA), résumés automatiquement : une erreur reste possible.</footer></body></html>`;
}
