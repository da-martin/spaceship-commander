/* Banco visual de los cascos (docs/plan-cascos-rediseno.md): cada casco, su boceto y cómo queda en
 * todas las escenas del juego. Uso: node banco.mjs salida.html faro dardo… */
import {writeFileSync,readFileSync} from 'node:fs';
const R=new URL('../../../public/js/',import.meta.url);
const {shipArt}=await import(new URL('ui/ship-art.js',R)); const {refitArt}=await import(new URL('ui/dock-art.js',R)); const {HULL_THUMB}=await import(new URL('ui/hull-art.js',R)); const {HULLS}=await import(new URL('config.js',R));
const {ship}=await import(new URL('ui/flagship-art.js',R));
const {ALL,draw}=await import('./r.mjs');
const PICK={faro:4,halcon:5,sombra:0,halo:0,bastion:5,tridente:5,arca:5,mantis:17,dardo:0,mula:4,yunque:9};
const K=['engines','bridge','comms','quarters','cargo','spirit','social','craft','health'];
const css=readFileSync(new URL('../index.html',R),'utf8').match(/<style[^>]*>[\s\S]*?<\/style>/g).join('');
let u=0; const uniq=s=>{const p='u'+u+++'_'; return s.replace(/( id="|url\(#)([^")]+)/g,`$1${p}$2`)};
const V=(h,scene,lv,n,cond=100)=>({hull:h,scene,system:'madre',to:'zeta',berths:n,mods:Object.fromEntries(K.map(k=>[k,[lv,cond]]))});
const src=readFileSync(new URL('ui/dock-view.js',R),'utf8').match(/on:\{([^}]*)\}/)[1], COL=Object.fromEntries([...src.matchAll(/(\w):'([^']+)'/g)].map(m=>[m[1],m[2]]));   // los colores del Muelle
const thumb=(h,z)=>`<svg viewBox="0 0 300 300" width="${z}" height="${z}" style="background:#0a0f1a;border-radius:10px">${HULL_THUMB[h].replace(/"([FSLG])"/g,(_,k)=>`"${COL[k]}"`)}</svg>`;
const zoom=s=>s.replace('viewBox="0 0 300 300"','viewBox="50 48 200 204"');
const page=h=>{ const other=h==='faro'?'halo':'faro', c=[
 ['Boceto elegido',draw(ALL[h][PICK[h]][1],{size:300,mini:false}).replace('viewBox="0 0 370 300"','viewBox="0 0 300 300"').replace(/width="370" height="300"/,'width="300" height="300"')],
 ['En el juego, de cerca (nivel 5, 7 literas)',zoom(shipArt(V(h,'orbit',5,7)))],['En el juego, de cerca (nivel 0, 2 literas)',zoom(shipArt(V(h,'home',0,2)))],
 ['En el sistema, nivel 2',shipArt(V(h,'home',2,4))],['En misión, nivel 3',shipArt(V(h,'away',3,5))],['Salto',shipArt(V(h,'jump',5,7))],
 ['Muelle: cambio al 40 %',refitArt({...V(h,'refit',3,5),refit:{from:other,to:h,p:.4,was:0}})],['Muelle: cancelando (contorno)',refitArt({...V(h,'refit',3,5),refit:{from:other,to:h,back:true,p:.4,was:.6}})],
 ['Módulos dañados (20 %)',zoom(shipArt(V(h,'home',3,5,20)))]];
 return `<h2>${HULLS[h].name}</h2><div class="gb">${c.map(([t,s])=>`<figure><div class="art">${uniq(s)}</div><figcaption>${t}</figcaption></figure>`).join('')}</div><div class="th">${[96,64,56].map(z=>thumb(h,z)).join('')}<svg viewBox="0 0 200 90" width="200" height="90" style="background:#060b14">${uniq('<defs><radialGradient id="exhG"><stop offset="0" stop-color="#cffafe"/><stop offset="1" stop-color="#22d3ee" stop-opacity="0"/></radialGradient></defs>'+ship(h,100,45,.28))}</svg><span>Miniaturas del Muelle (96, 64 y 56 px) y escolta de la insignia</span></div>`; };
const hs=process.argv.slice(3);
writeFileSync(process.argv[2],`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Cascos en el juego</title>${css}<style>body{margin:0 auto;max-width:1320px;padding:16px;background:#060b14;color:#e2f4fa;font:16px/1.4 system-ui,sans-serif}h1{font-size:30px;margin:0 0 4px}h2{font-size:24px;margin:28px 0 10px}p{color:#a9c6d4;margin:0}.gb{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}@media(max-width:640px){.gb{grid-template-columns:repeat(2,minmax(0,1fr))}}figure{margin:0}.art{border:1px solid #1f3b52;border-radius:10px;overflow:hidden;--jump-persp:560px}.art>svg{display:block;width:100%;height:auto}figcaption{font-size:14px;color:#a9c6d4;margin-top:4px}.th{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-top:12px;font-size:14px;color:#a9c6d4}</style></head><body><h1>Cascos nuevos, dentro del juego</h1><p>Dibujados con el código del juego. Arriba a la izquierda, el boceto que elegiste.</p>${hs.map(page).join('')}</body></html>`);
