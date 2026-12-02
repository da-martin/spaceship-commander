/* Boceto sin usar: casco cilíndrico (propuesto como nuevo dibujo del Bastión, diciembre de 2026).
 * Un cilindro largo en dos tramos, unidos por un anillo central de dos aros, con placas
 * que sobresalen de los bordes y las puntas escalonadas. No está en el juego.
 *
 * Sigue el formato de HULL_ART (public/js/ui/hull-art.js): para usarlo, copiar este objeto
 * como una entrada más de HULL_ART y `thumb` como su entrada en SIL (ui/dock-view.js).
 * Usa los degradados hullG y podG (definidos en ship-view.js y dock-art.js) y exhG (ship-view.js).
 * Imagen: docs/bocetos/casco-cilindro.png. */
const A='#4fd0e8', MOD='fill="#16273f" stroke="#3f7f96"', LINE='stroke="#2a4c68" stroke-width="1.2"', GLASS='#9fe7f5';
const LIGHT=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#0e3a4a" stroke="${A}" stroke-width="1.2"/>`;
const rows=(n,cols)=>Math.max(1,Math.ceil(n/cols));
const dots=(n,cols,x0,dx,y0,dy,r=2)=>Array.from({length:n},(_,i)=>`<circle cx="${x0+dx*(i%cols)}" cy="${y0+dy*Math.floor(i/cols)}" r="${r}" fill="${GLASS}" fill-opacity=".55"/>`).join('');
const exhScale=(lv)=>0.75+0.1*lv;
// silueta: punta escalonada, tramo de proa, anillo, tramo de popa, punta escalonada
const OUT='M128 14 L172 14 L172 22 L186 22 L186 30 L196 30 L196 136 L204 136 L204 166 L196 166 L196 266 L186 266 L186 274 L172 274 L172 282 L128 282 L128 274 L114 274 L114 266 L104 266 L104 166 L96 166 L96 136 L104 136 L104 30 L114 30 L114 22 L128 22 Z';
// placas que sobresalen del borde (izquierda; la derecha va en espejo con otro reparto)
const L=[[38,22],[66,14],[92,26],[178,20],[206,14],[232,22]], R=[[46,16],[72,28],[108,16],[176,26],[210,20],[240,14]];
const plates=L.map(([y,h])=>`<rect x="99" y="${y}" width="6" height="${h}" rx="1"/>`).join('')+R.map(([y,h])=>`<rect x="195" y="${y}" width="6" height="${h}" rx="1"/>`).join('');
// juntas de placas: costuras curvas (dan volumen de cilindro) y paneles escalonados
const bow=(y,x0=104,x1=196,k=4)=>`M${x0} ${y} Q150 ${y+k} ${x1} ${y}`;
export const CYL={
  podAt:[[117,112],[183,112],[117,206],[183,206]], bridgeY:52, outline:OUT,
  exh:(lv,big)=>{ const f=exhScale(lv); return [[134,298,10,18],[166,298,10,18]].map(([x,y,rx,ry])=>[x,y,rx*f,ry*big,true]); },
  engines:`<g ${MOD} stroke-width="1.6"><path d="M124 280 L144 280 L142 294 L126 294 Z"/><path d="M156 280 L176 280 L174 294 L158 294 Z"/></g>
  <g fill="${A}" fill-opacity=".45"><rect x="128" y="288" width="12" height="3" rx="1.5"/><rect x="160" y="288" width="12" height="3" rx="1.5"/></g>`,
  under:`<g fill="#16273f" stroke="#3f7f96" stroke-width="1.2">${plates}</g>`,
  hull:`<path d="${OUT}" fill="url(#hullG)" stroke="${A}" stroke-width="2.4" stroke-linejoin="round"/>
  <g fill="url(#podG)" opacity=".55"><rect x="104" y="30" width="92" height="106"/><rect x="104" y="166" width="92" height="100"/></g>
  <path d="${bow(30)} ${bow(84)} ${bow(124)} ${bow(178)} ${bow(232)} ${bow(266)} M118 30 L118 136 M182 30 L182 136 M118 166 L118 266 M182 166 L182 266 M118 56 L104 56 M182 64 L196 64 M118 100 L104 100 M182 150 L196 150 M118 196 L104 196 M182 210 L196 210 M118 250 L104 250 M182 244 L196 244" fill="none" ${LINE}/>
  <rect x="100" y="134" width="100" height="34" fill="#0a1322" stroke="${A}" stroke-width="1.6"/>
  <g fill="#132037" stroke="${A}" stroke-width="2"><rect x="94" y="132" width="112" height="13" rx="3"/><rect x="94" y="157" width="112" height="13" rx="3"/></g>
  <path d="${bow(138,94,206,5)} ${bow(163,94,206,5)} ${bow(151,100,200,5)}" fill="none" stroke="#3f7f96" stroke-width="1.3"/>
  <g fill="#1b2d49" stroke="#2a4c68" stroke-width="1">${[[105,40,10,12],[185,46,10,10],[105,174,10,10],[185,172,10,14],[105,226,10,12],[185,230,10,10]].map(([x,y,w,h])=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1"/>`).join('')}</g>
  <g fill="${GLASS}" fill-opacity=".45">${[66,72,78,246,252,258].map(y=>`<rect x="107" y="${y}" width="6" height="2.5"/><rect x="187" y="${y}" width="6" height="2.5"/>`).join('')}</g>`,
  bridge:`<rect x="134" y="40" width="32" height="24" rx="5" fill="#0e3a4a" stroke="${GLASS}" stroke-width="1.4"/><path d="M139 46 L161 46 L161 54 Q150 58 139 54 Z" fill="${GLASS}" fill-opacity=".3"/>`,
  comms:(lv)=>`<line x1="150" y1="96" x2="150" y2="78" stroke="${A}" stroke-width="1.6"/><ellipse cx="150" cy="76" rx="${7+lv}" ry="4" fill="#0e3a4a" stroke="${A}" stroke-width="1.3"/>`,
  cargo:(lv)=>{ const h=14+3*lv; return `<rect x="134" y="${102}" width="32" height="${h}" rx="3" ${MOD} stroke-width="1.5"/><path d="M134 ${102+h/2} L166 ${102+h/2}" ${LINE}/>`; },
  quarters:(n)=>`<rect x="137" y="178" width="26" height="${6+8*rows(n,2)}" rx="3" ${MOD} stroke-width="1.5"/>${dots(n,2,144,12,185,8)}`,
  pods:(lv)=>[[117,112],[183,112],[117,206],[183,206]].map(([x,y],i)=>`<rect x="${x-10}" y="${y-14}" width="20" height="28" rx="3" ${MOD} stroke-width="1.6"/>${LIGHT(x,y,3+lv[i])}`),
  thumb:`<path d="M114 18 L186 18 L186 30 L196 30 L196 136 L204 136 L204 166 L196 166 L196 266 L186 266 L186 280 L114 280 L114 266 L104 266 L104 166 L96 166 L96 136 L104 136 L104 30 L114 30 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M104 84 L196 84 M104 232 L196 232 M96 151 L204 151" fill="none" stroke="L" stroke-width="3"/>
    <rect x="136" y="40" width="28" height="22" rx="4" fill="G" fill-opacity=".35"/>`,
};
