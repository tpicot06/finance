// Film souvenir. Rendu pur : draw(x, t, k) dessine l'image à l'instant t, à l'échelle k.
// path : trajet en pixels de carte ; stops : { at (longueur parcourue), name, fact, photos: [vignettes carrées] }
import { spread } from './lib.js';
export const W=1080,H=1920;
const SEA='#0d3b4f',RED='#e4572e',YEL='#ffc83d',CREAM='#fff8ec';
const cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,k)=>a+(b-a)*k,ease=k=>(k=cl(k))*k*(3-2*k),back=k=>{k=cl(k);const c=1.9;return 1+(c+1)*(k-1)**3+c*(k-1)**2};
export function film({path:P,stops,title,date,stats,car,hero,face}){
 const INTRO=2.8,WALK=1.7,OUT=4.4,N=stops.length,X0=[INTRO],// la bulle arrive après 1 s, puis on laisse le temps de la lire à voix basse
  LEN=stops.map(s=>Math.max(s.photos.length>1?.7+1.7*s.photos.length:3,s.fact?3+Math.max(1.5,s.fact.length/13):0)),EACH=LEN.map((l,i)=>(l-.55)/Math.max(1,stops[i].photos.length)),TINY=stops.length>9?155:215;
 for(let i=1;i<N;i++)X0.push(X0[i-1]+LEN[i-1]+WALK);
 const S=i=>X0[i],D=stops.map(s=>s.at),L=[0];for(let i=1;i<P.length;i++)L.push(L[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));
 const TOT=L.at(-1),at=d=>{let a=0,b=P.length-1;while(b-a>1){const m=(a+b)>>1;L[m]<d?a=m:b=m}const k=cl((d-L[a])/((L[b]-L[a])||1));return[mix(P[a][0],P[b][0],k),mix(P[a][1],P[b][1],k)]};
 const END=S(N-1)+LEN[N-1],T=END+OUT,xs=P.map(p=>p[0]),ys=P.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
 const over={x:(x0+x1)/2,y:(y0+y1)/2,s:Math.min(1.25,(W-260)/Math.max(1,x1-x0),880/Math.max(1,y1-y0))};
 const dist=t=>{if(t>END)return mix(D[N-1],TOT,ease((t-END)/1));for(let i=0;i<N;i++){const a=S(i)+LEN[i];if(t<a)return D[i];if(i<N-1&&t<a+WALK)return mix(D[i],D[i+1],ease((t-a)/WALK))}return D[N-1]};
 const events=[];stops.forEach((s,i)=>{events.push(['pop',S(i)+.15]);if(s.fact)events.push(['ding',S(i)+1]);for(let n=1;n<s.photos.length;n++)events.push(['pop',S(i)+.15+n*EACH[i]])});events.push(['tada',END+.7]);
 // Cadrage de la carte à l'instant t
 const cam=t=>{const d=dist(t),[mx,my]=at(d),st=stops.findIndex((_,i)=>t>=S(i)&&t<S(i)+LEN[i]),loc=st<0?0:t-S(st),o=t<INTRO?1-ease((t-1.9)/.9):t>END?ease((t-END)/1.1):0;
  let sy=.62;if(st>=0)sy=mix(.62,.925,Math.min(ease(loc/.45),1-ease((loc-LEN[st]+.4)/.4)));
  return{d,mx,my,st,loc,o,s:mix(1.25,over.s,o),fx:mix(mx,over.x,o),fy:mix(my,over.y,o),ay:H*mix(sy,.59,o)}};
 // Morceaux de carte réellement visibles pendant le film
 const views=[];for(let t=0;t<T;t+=.1){const c=cam(t);views.push([c.fx-W/2/c.s,c.fy-c.ay/c.s,c.fx+W/2/c.s,c.fy+(H-c.ay)/c.s])}
 let map=null;const setMap=(img,x,y)=>map={img,x,y};
 const rr=(x,a,b,w,h,r)=>{x.beginPath();x.roundRect(a,b,w,h,r)};
 const font=(x,s,b)=>x.font=`${b||''} ${s}px "Patrick Hand", sans-serif`;
 const wrap=(x,s,w)=>{const o=[];let l='';for(const m of s.split(' ')){if(l&&x.measureText(l+' '+m).width>w){o.push(l);l=m}else l+=(l?' ':'')+m}o.push(l);return o};
 function walker(x,px,py,s,t,moving,dir,hop){
  const c=moving?Math.sin(t*17):0,bob=moving?Math.abs(Math.sin(t*17))*7:Math.sin(t*3)*2;
  x.save();x.translate(px,py);x.scale(s,s);x.fillStyle='#0004';x.beginPath();x.ellipse(0,0,34-hop*.1,10,0,0,7);x.fill();x.scale(dir,1);x.translate(0,-bob-hop);
  x.lineCap=x.lineJoin='round';const limb=(col,w,pts)=>{x.strokeStyle=col;x.lineWidth=w;x.beginPath();x.moveTo(...pts[0]);pts.slice(1).forEach(p=>x.lineTo(...p));x.stroke()};
  limb('#28536b',13,[[0,-48],[-c*16,-24],[-c*24,-4]]);limb('#33688a',13,[[0,-48],[c*16,-24],[c*24,-4]]);limb('#fff',11,[[-c*24,-4],[-c*24+9,-4]]);limb('#fff',11,[[c*24,-4],[c*24+9,-4]]);
  x.fillStyle='#2f9e6e';rr(x,-34,-98,24,46,10);x.fill(); // sac à dos
  x.fillStyle=RED;rr(x,-20,-104,40,60,17);x.fill();
  const up=hop>1?-1:0;limb('#f3b98f',10,[[2,-92],[c*18+(up?24:10),up?-116:-70],[c*24+(up?34:16),up?-140:-58]]);
  x.fillStyle='#f9c9a3';x.beginPath();x.arc(3,-128,27,0,7);x.fill();
  x.fillStyle='#2a1c14';x.beginPath();x.arc(13,-130,3.4,0,7);x.fill();x.strokeStyle='#2a1c14';x.lineWidth=3;x.beginPath();x.arc(11,-122,8,.2,1.7);x.stroke();
  x.fillStyle='#ff9a8a88';x.beginPath();x.arc(3,-118,5,0,7);x.fill();
  x.fillStyle=YEL;x.beginPath();x.ellipse(2,-145,38,9,-.06,0,7);x.fill();x.beginPath();x.ellipse(1,-150,23,21,0,Math.PI,0);x.fill();x.strokeStyle=RED;x.lineWidth=6;x.beginPath();x.moveTo(-21,-149);x.lineTo(23,-150);x.stroke();x.restore()}
 // Le voyageur qui se filme : casquette, chemise ouverte, caméra à bout de bras
 function vlogger(x,px,py,s,t,moving,dir,hop){
  const c=moving?Math.sin(t*15):0,bob=moving?Math.abs(Math.sin(t*15))*8:Math.sin(t*3)*2;
  x.save();x.translate(px,py);x.scale(s,s);x.fillStyle='#0004';x.beginPath();x.ellipse(0,0,36-hop*.1,10,0,0,7);x.fill();x.scale(dir,1);x.translate(0,-bob-hop);x.rotate(moving?.05:0);
  x.lineCap=x.lineJoin='round';const limb=(col,w,pts)=>{x.strokeStyle=col;x.lineWidth=w;x.beginPath();x.moveTo(...pts[0]);pts.slice(1).forEach(p=>x.lineTo(...p));x.stroke()};
  limb('#f0b68c',10,[[-6,-92],[-c*16-12,-72],[-c*24-10,-54]]);
  limb('#41658a',14,[[0,-50],[-c*17,-26],[-c*27,-6]]);limb('#4d78a3',14,[[0,-50],[c*17,-26],[c*27,-6]]);limb('#7a4a2b',12,[[-c*27,-5],[-c*27+11,-5]]);limb('#7a4a2b',12,[[c*27,-5],[c*27+11,-5]]);
  x.fillStyle='#8a6d3b';rr(x,-40,-106,28,56,12);x.fill();x.fillStyle='#c9a35b';rr(x,-41,-114,30,12,6);x.fill(); // sac et duvet roulé
  x.fillStyle='#fff';rr(x,-20,-106,42,60,15);x.fill();x.fillStyle='#d8452b';rr(x,-22,-106,28,62,13);x.fill();x.beginPath();x.moveTo(16,-104);x.lineTo(23,-98);x.lineTo(24,-48);x.lineTo(15,-46);x.fill();
  x.fillStyle='#f6c39b';x.beginPath();x.arc(4,-130,27,0,7);x.fill();x.fillStyle='#5a3b22';x.beginPath();x.arc(-3,-134,27,1.9,4.9);x.fill();
  x.fillStyle='#2a1c14';for(const e of[9,21]){x.beginPath();x.arc(e,-132,3.2,0,7);x.fill()}x.fillStyle='#fff';x.strokeStyle='#8d3b2c';x.lineWidth=2.5;x.beginPath();x.arc(14,-121,9,0,Math.PI);x.closePath();x.fill();x.stroke();
  x.fillStyle='#2f9e6e';x.beginPath();x.arc(3,-139,27,Math.PI*1.02,Math.PI*1.98);x.fill();limb('#2f9e6e',7,[[24,-141],[42,-138]]);
  const h=Math.sin(t*4)*3;limb('#d8452b',13,[[6,-94],[24,-92]]);limb('#f6c39b',10,[[24,-92],[52,-104+h]]);limb('#333',5,[[52,-100+h],[64,-122+h]]); // bras, perche
  x.save();x.translate(68,-130+h);x.rotate(-.12);x.fillStyle='#22303a';rr(x,-14,-13,32,26,6);x.fill();x.fillStyle='#8fd0ea';x.beginPath();x.arc(-13,0,8,0,7);x.fill();x.strokeStyle='#22303a';x.lineWidth=3;x.stroke();if(Math.sin(t*7)>-.2){x.fillStyle='#ff3b30';x.beginPath();x.arc(10,-6,4,0,7);x.fill()}x.restore();x.restore()}
 // Le bonhomme en papier découpé : membres en bâtons, photo en guise de tête, mouvement saccadé (10 poses par seconde)
 function paper(x,px,py,s,t,moving,dir,hop){
  const q=Math.floor(t*10)/10,a=q*Math.PI*2*1.25,c=moving?Math.sin(a):.3,sway=moving?Math.sin(a)*.09:Math.sin(Math.floor(t*4)/4*3)*.03,bob=moving?Math.abs(Math.cos(a))*7:0,INK='#22303a';
  x.save();x.translate(px,py);x.scale(s*1.16,s*1.16);x.fillStyle='#0004';x.beginPath();x.ellipse(0,0,34-hop*.1,9,0,0,7);x.fill();x.translate(0,-hop);x.scale(dir,1);x.lineCap=x.lineJoin='round';
  const line=(w,...p)=>{const go=(col,W,d)=>{x.strokeStyle=col;x.lineWidth=W;x.beginPath();p.forEach(([u,v],i)=>i?x.lineTo(u+d,v+d):x.moveTo(u+d,v+d));x.stroke()};go('#0003',w,3);go('#fff',w+5,0);go(INK,w,0)};
  // jambes raides, en ciseaux : chaque pied se lève en revenant vers l'avant
  const leg=(k,up)=>{const g=k*.62,L=47-up*9,fx=Math.sin(g)*L,fy=-52+Math.cos(g)*L;line(5,[k*3,-52-bob*.5],[fx,fy],[fx+10,fy-1])};
  leg(-c,moving?Math.max(0,-Math.cos(a)):0);leg(c,moving?Math.max(0,Math.cos(a)):0);
  x.translate(0,-50-bob);x.rotate(sway);
  line(5,[-14,-38],[-24-c*7,-22],[-20-c*14,-7]); // bras arrière
  x.fillStyle='#0003';rr(x,-33,-41,20,34,5);x.fill();x.fillStyle='#e07b39';x.strokeStyle=INK;x.lineWidth=3.5;rr(x,-36,-44,20,34,5);x.fill();x.stroke();line(3,[-34,-27],[-19,-27]); // sac à dos
  // marinière découpée de travers
  const body=()=>{x.beginPath();x.moveTo(-19,-46);x.lineTo(18,-49);x.lineTo(21,1);x.lineTo(-17,4);x.closePath()};
  x.save();x.translate(3,4);x.fillStyle='#0003';body();x.fill();x.restore();x.fillStyle='#fffdf5';body();x.fill();x.save();body();x.clip();x.strokeStyle='#2b6ca3';x.lineWidth=5;for(let i=0;i<5;i++){x.beginPath();x.moveTo(-24,-39+i*10);x.lineTo(26,-42+i*10);x.stroke()}x.restore();x.strokeStyle=INK;x.lineWidth=3.5;body();x.stroke();
  line(5,[15,-39],[27+c*5,-27],[42+c*3,-37]); // bras avant, carte à la main
  x.save();x.translate(47+c*3,-42);x.rotate(.12-sway*2);x.fillStyle='#fff';x.strokeStyle=INK;x.lineWidth=2.5;for(const i of[-1,0,1]){x.fillStyle=i?'#d9efcf':'#bfe3ef';x.beginPath();x.moveTo(i*10-5,-11+(i?0:3));x.lineTo(i*10+5,-11+(i?3:0));x.lineTo(i*10+5,11+(i?3:0));x.lineTo(i*10-5,11+(i?0:3));x.closePath();x.fill();x.stroke()}x.fillStyle=RED;x.beginPath();x.arc(1,-1,3.5,0,7);x.fill();x.restore();
  // tête : elle penche à l'opposé du corps, avec un temps de retard
  line(5,[0,-47],[0,-56]);x.translate(0,-54);x.rotate((moving?-Math.sin(a-.7)*.2:-sway*1.5)+.04);
  x.fillStyle='#0004';x.fillRect(-30,-66,68,70);x.fillStyle='#fff';x.fillRect(-35,-70,70,70);x.save();x.beginPath();x.rect(-31,-66,62,62);x.clip();
  if(face){x.translate(0,-35);x.scale(dir,1);x.drawImage(face,-31,-31,62,62)}
  else{x.fillStyle='#cfe8f0';x.fillRect(-31,-66,62,62);x.fillStyle='#f6c39b';x.beginPath();x.arc(0,-33,21,0,7);x.fill();x.fillStyle='#5a3b22';x.beginPath();x.arc(0,-39,22,Math.PI*.97,Math.PI*2.03);x.fill();x.fillStyle=INK;for(const e of[-7,9]){x.beginPath();x.arc(e,-33,2.8,0,7);x.fill()}x.strokeStyle='#8d3b2c';x.lineWidth=3;x.beginPath();x.arc(1,-27,9,.2,2.9);x.stroke()}
  x.restore();x.restore()}
 // Polaroids dessinés une seule fois : les ombres coûtent cher sur un téléphone
 const card=(im,name)=>{const c=document.createElement('canvas');c.width=700;c.height=770;const x=c.getContext('2d');x.scale(.75,.75);x.translate(467,500);
  x.shadowColor='#0007';x.shadowBlur=30;x.shadowOffsetY=12;x.fillStyle='#fff';rr(x,-400,-440,800,900,14);x.fill();x.shadowColor='transparent';x.drawImage(im,-360,-400,720,720);
  x.fillStyle=SEA;x.textAlign='center';let f=76;font(x,f);while(x.measureText(name).width>720&&f>34)font(x,f-=2);x.fillText(name,0,410);x.fillStyle='#ffe08acc';x.rotate(-.05);x.fillRect(-95,-470,190,58);return c};
 // Seules celles de l'étape en cours restent en mémoire, plus une miniature par étape pour la fin
 const mini=stops.map(s=>{if(!s.photos.length)return null;const c=document.createElement('canvas');c.width=210;c.height=231;c.getContext('2d').drawImage(card(s.photos[0],s.name),0,0,210,231);return c});
 let hot=-1,cards=[];const deck=i=>{if(hot!==i){hot=i;cards.forEach(c=>c&&(c.width=0));cards=[]}return n=>cards[n]||=card(stops[i].photos[n],stops[i].name)};
 const polaroid=(x,c,cx,cy,s,rot)=>{x.save();x.translate(cx,cy);x.rotate(rot);x.scale(s/.75,s/.75);x.drawImage(c,-350,-375,700,770);x.restore()};
 // Étape sans photo : une pancarte
 const sign=(x,name,cy,s,rot)=>{x.save();x.translate(W/2,cy);x.scale(s,s);x.rotate(rot);font(x,104);const ls=wrap(x,name,800).slice(0,3),h=ls.length*112+90;x.fillStyle='#8a5a34';x.fillRect(-22,h/2-10,44,190);x.fillStyle='#fff';x.strokeStyle=SEA;x.lineWidth=10;rr(x,-450,-h/2,900,h,40);x.fill();x.stroke();x.fillStyle=SEA;x.textAlign='center';ls.forEach((l,i)=>x.fillText(l,0,(i-(ls.length-1)/2)*112+34));x.restore()};
 // La voiture, pour les grandes balades
 function auto(x,px,py,s,t,moving,dir,hop){x.save();x.translate(px,py);x.scale(s*dir,s);x.fillStyle='#0004';x.beginPath();x.ellipse(0,0,74,11,0,0,7);x.fill();x.translate(0,-hop-(moving?Math.abs(Math.sin(t*20))*4:0));
  x.fillStyle='#8a5a34';rr(x,-34,-104,56,20,5);x.fill();x.fillStyle='#2f9e6e';rr(x,-26,-122,38,19,5);x.fill();x.fillStyle='#bfe3ef';x.beginPath();x.moveTo(-46,-48);x.lineTo(-34,-86);x.lineTo(24,-86);x.lineTo(46,-48);x.fill();
  x.fillStyle='#f9c9a3';x.beginPath();x.arc(8,-62,14,0,7);x.fill();x.fillStyle=YEL;x.beginPath();x.ellipse(8,-72,20,5,0,0,7);x.fill();x.strokeStyle=RED;x.lineWidth=7;x.beginPath();x.moveTo(-46,-48);x.lineTo(-34,-86);x.lineTo(24,-86);x.lineTo(46,-48);x.stroke();
  x.fillStyle=RED;rr(x,-72,-50,146,36,14);x.fill();x.fillStyle=YEL;x.beginPath();x.arc(68,-36,6,0,7);x.fill();for(const w of[-42,42]){x.fillStyle='#22303a';x.beginPath();x.arc(w,-13,16,0,7);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(w,-13,6,0,7);x.fill()}x.restore()}
 const badge=(x,a,b,r,n)=>{x.fillStyle=RED;x.strokeStyle='#fff';x.lineWidth=r*.2;x.beginPath();x.arc(a,b,r,0,7);x.fill();x.stroke();x.fillStyle='#fff';x.textAlign='center';font(x,r*1.35);x.fillText(n,a,b+r*.45)};
 function bubble(x,t0,text,tipx,tipy){
  const k=back(t0/.4);if(k<=0)return;const y=1135,h=270;x.save();x.translate(W/2,y+h);x.scale(k,k);x.translate(-W/2,-y-h);
  x.fillStyle='#fff';x.strokeStyle=SEA;x.lineWidth=8;x.lineJoin='round';rr(x,60,y,W-120,h,48);x.stroke();x.beginPath();x.moveTo(tipx-40,y+h-6);x.lineTo(tipx+6,tipy);x.lineTo(tipx+40,y+h-6);x.stroke();x.fill();rr(x,60,y,W-120,h,48);x.fill();
  x.save();x.translate(300,y+4);x.rotate(-.035);x.fillStyle=YEL;rr(x,-190,-44,430,84,24);x.fill();x.fillStyle=SEA;font(x,58);x.textAlign='center';x.fillText('Le saviez-vous ?',25,18);x.restore();
  x.fillStyle='#10252e';x.textAlign='center';let z=63,ls;do{font(x,z);ls=wrap(x,text,W-210)}while(ls.length*z*1.1>205&&(z-=3)>30);ls.forEach((l,i)=>x.fillText(l,W/2,y+150+(i-(ls.length-1)/2)*z*1.1+z*.25));x.restore()}
 // Vue finale : les photos se posent autour de leur étape, sans se recouvrir
 const pics=stops.map((_,i)=>i).filter(i=>mini[i]),OV=p=>[(p[0]-over.x)*over.s+W/2,(p[1]-over.y)*over.s+H*.59],spots=spread(pics.map(i=>OV(at(D[i]))),TINY,{x:15,y:470,w:W-30,h:1210});
 function draw(x,t,k0=1){
  t=cl(t,0,T-.001);const{d,mx,my,st,loc,o,s,fx,fy,ay}=cam(t),X=a=>(a-fx)*s+W/2,Y=b=>(b-fy)*s+ay;
  x.setTransform(k0,0,0,k0,0,0);x.fillStyle='#dfeef2';x.fillRect(0,0,W,H);if(map)x.drawImage(map.img,X(map.x),Y(map.y),map.img.width*s,map.img.height*s);x.fillStyle='#fff8ec42';x.fillRect(0,0,W,H);
  // trajet : pointillés à venir, trait plein parcouru
  x.lineCap=x.lineJoin='round';const line=(a,b)=>{x.beginPath();x.moveTo(...(p=>[X(p[0]),Y(p[1])])(at(a)));P.forEach((p,i)=>{if(L[i]>a&&L[i]<b)x.lineTo(X(p[0]),Y(p[1]))});const e=at(b);x.lineTo(X(e[0]),Y(e[1]))};
  if(d<TOT-1){x.setLineDash([4,26]);x.strokeStyle=SEA;x.lineWidth=11;line(d,TOT);x.stroke();x.setLineDash([])}
  if(d>1){line(0,d);x.strokeStyle='#fff';x.lineWidth=26;x.stroke();x.strokeStyle=RED;x.lineWidth=15;x.stroke()}
  stops.forEach((_,i)=>{const [a,b]=at(D[i]);badge(x,X(a),Y(b),t>=S(i)?30:24,i+1)});
  // mini-polaroids laissés sur la carte dans la vue finale
  if(t>END)pics.forEach((i,n)=>{const k=back((t-END-.7-n*.16)/.4);if(k<=0)return;const [a,b]=at(D[i]),[px,py]=spots[n];x.strokeStyle=SEA;x.lineWidth=6;x.beginPath();x.moveTo(X(a),Y(b));x.lineTo(px,py);x.stroke();polaroid(x,mini[i],px,py,.235*TINY/215*k,[.09,-.08,.06,-.1,.07][i%5]);badge(x,X(a),Y(b),26,i+1)});
  // bonhomme
  const mv=st<0&&t>INTRO&&t<END,a2=at(Math.min(d+6,TOT)),a1=at(Math.max(0,d-6)),dir=a2[0]<a1[0]-1&&mv?-1:1;let py=Y(my),hop=0;
  if(t<1.7){const k=cl((t-.9)/.55);py=mix(-250,Y(my),k*k);if(k>=1)hop=Math.abs(Math.sin((t-1.45)*12))*30*Math.exp(-(t-1.45)*6)}
  if(st>=0)hop=Math.abs(Math.sin(loc*9))*26*(1-ease((loc-.2)/.9));if(t>END+1)hop=Math.abs(Math.sin((t-END)*8))*34;
  (car?auto:hero==='papier'?paper:hero==='camera'?vlogger:walker)(x,X(mx),py-(t>END?0:8),mix(1.55,1.15,o),t,mv,dir,hop);
  // titre
  if(t<2.7){const k=back((t-.15)/.5),e=ease((t-2.3)/.4);if(k>0){x.save();x.translate(W/2,330-e*700);x.scale(k,k);x.rotate(-.03);x.shadowColor='#0005';x.shadowBlur=30;x.shadowOffsetY=12;x.fillStyle=SEA;rr(x,-440,-170,880,320,54);x.fill();x.shadowColor='transparent';x.textAlign='center';x.fillStyle='#fff';let f=150;font(x,f);while(x.measureText(title).width>800&&f>50)font(x,f-=4);x.fillText(title,0,10);x.fillStyle=YEL;font(x,66);x.fillText(date,0,100);x.restore()}}
  if(st>=0){const i=st,k=back((loc-.15)/.45),e=ease((loc-LEN[i]+.38)/.38),r=[-.05,.045,-.035,.05,-.045][i%5],wob=Math.sin(loc*14)*.05*Math.exp(-loc*3),q=stops[i];
   if(k>0){if(q.photos.length){const get=deck(i),top=cl(Math.floor((loc-.15)/EACH[i]),0,q.photos.length-1);for(let n=Math.max(0,top-2);n<=top;n++){const u=n?back((loc-.15-n*EACH[i])/.45):k,z=n%3-(n?.5:0);if(u>0)polaroid(x,get(n),mix(W/2+z*26,X(mx),e),mix(620+z*18,Y(my),e),u*(1-e*.97),(n?r*[1,-1.6,.5][n%3]:r+wob)+(1-u)*.7)}}else sign(x,q.name,560,k*(1-e),r+wob);
    if(e<.05)badge(x,150,q.photos.length?190:360,64*k,i+1)}
   if(q.fact&&e<.5)bubble(x,loc-1,q.fact,W/2,1478)}
  if(t>END){const k=back((t-END-.8)/.5);if(k>0){x.save();x.translate(W/2,250);x.scale(k,k);x.rotate(-.02);x.fillStyle=SEA;rr(x,-460,-150,920,310,54);x.fill();x.textAlign='center';x.fillStyle='#fff';font(x,112);x.fillText('Quelle balade !',0,-22);x.fillStyle=YEL;let f=72;font(x,f);while(x.measureText(stats).width>840)font(x,f-=2);x.fillText(stats,0,88);x.restore()}
   const u=t-END-.7;if(u>0)for(let i=0;i<110;i++){const a=(i*137.5)%360/57.3,v=500+(i*73)%900,cx=W/2+Math.cos(a)*v*.7*(1-Math.exp(-u*1.6)),cy=520-Math.abs(Math.sin(a))*v*.55*(1-Math.exp(-u*3))+u*u*190+u*(i%7)*25;x.save();x.translate(cx,cy);x.rotate(u*(3+i%5)+i);x.fillStyle=[RED,YEL,'#2f9e6e','#4aa8d8','#fff'][i%5];x.fillRect(-13,-8*Math.abs(Math.cos(u*6+i))-2,26,16*Math.abs(Math.cos(u*6+i))+4);x.restore()}
   const c=ease((t-END-1.6)/.5);if(c){x.globalAlpha=c;x.fillStyle=SEA;rr(x,W/2-260,1735,520,92,46);x.fill();x.fillStyle='#fff';x.textAlign='center';font(x,54);x.fillText('Créé avec GuideIA',W/2,1798);x.globalAlpha=1}}
  x.font='24px sans-serif';x.textAlign='right';x.fillStyle='#ffffffd9';x.fillRect(W-452,H-42,452,42);x.fillStyle='#10252e';x.fillText('© les contributeurs d’OpenStreetMap',W-14,H-13);
 }
 return{T,draw,events,views,setMap}}
