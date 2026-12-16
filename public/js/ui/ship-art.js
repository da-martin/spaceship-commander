/* El dibujo de la nave a partir de su tarjeta (core/card.js): solo texto SVG, sin DOM
 * ni partida, para poder probarlo con node --test. Lo usan ui/ship-view.js (el panel)
 * y su variante shipArtFor (las miniaturas de la alianza).
 *
 * En el salto la nave va a la mitad de tamaño (JUMP_SCALE) y en una capa propia
 * inclinada con perspectiva (.jump-art/.jump-ship, en index.html) para que la proa
 * quede lejos, hacia el núcleo del túnel, y la popa cerca. El resto de escenas van
 * en un solo <svg> con el fondo detrás. */
import { HULLS, SHIP_LV_MAX } from '../config.js';
import { sysOf, sysPrep } from '../systems.js';
import { HULL_ART } from './hull-art.js';
import { shipBackdrop } from './scene-art.js';

// La nave ocupa solo parte del dibujo: deja espacio alrededor (y margen para
// naves más grandes algún día). Escala sobre el centro del lienzo de 300.
export const SHIP_SCALE = 0.65;
// En el salto, la mitad de pequeña: el túnel manda y la nave parece entrar en él.
export const JUMP_SCALE = 0.325;
// Perspectiva de la capa inclinada: × el lado mayor del recuadro, en px de
// perspective(). Con 1,35 da el mismo aspecto en el panel (290 px), en el móvil
// (todo el ancho) y en las miniaturas (76 px). ui/ship-view.js la pasa a --jump-persp.
export const JUMP_PERSP = 1.35;
export const JUMP_TILT = 18;   // grados de rotateX: proa hacia dentro, popa hacia fuera

const PODS = ['spirit', 'social', 'craft', 'health'];   // arriba a babor, arriba a estribor, abajo a babor, abajo a estribor

// Degradados de la propia nave (el fondo del salto trae los suyos en scene-art.js).
const DEFS = `<linearGradient id="hullG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2d49"/><stop offset=".45" stop-color="#132037"/><stop offset="1" stop-color="#0c1526"/></linearGradient>
    <linearGradient id="podG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0a1220"/><stop offset=".35" stop-color="#22385a"/><stop offset="1" stop-color="#0a1220"/></linearGradient>
    <radialGradient id="exhG"><stop offset="0" stop-color="#cffafe"/><stop offset=".4" stop-color="#22d3ee" stop-opacity=".6"/><stop offset="1" stop-color="#22d3ee" stop-opacity="0"/></radialGradient>`;
const SKY = `<radialGradient id="skyG"><stop offset="0" stop-color="#1b3a52" stop-opacity=".45"/><stop offset="1" stop-color="#1b3a52" stop-opacity="0"/></radialGradient>`;

// La nave ocupa solo parte del dibujo y no lleva ni una etiqueta encima: todo el
// texto vive en el panel de al lado.
export function shipArt(V) {
  const scene = V.scene, m = Object.fromEntries(Object.entries(V.mods).map(([k, [lv, cond]]) => [k, { lv, cond }]));
  const tot = Object.values(m).reduce((a, x) => a + x.lv, 0), where = sysPrep(sysOf(V.system), 'en');
  // Todos los módulos existen desde el día uno: una nave necesita puente y
  // motores para volar. El nivel solo decide cuánto crece cada pieza.
  // El estado solo atenúa; el dato exacto lo da el panel.
  const op = k => (0.45 + 0.55 * m[k].cond / 100).toFixed(2);

  // El casco (ui/hull-art.js): su silueta y dónde va cada módulo.
  const id = Object.hasOwn(HULL_ART, V.hull) ? V.hull : 'faro', H = HULL_ART[id];
  const aria = `Nave ${HULLS[id].name} de nivel ${tot} de ${SHIP_LV_MAX}, ${scene === 'home' ? where : scene === 'jump' ? 'saltando a otro sistema' : scene === 'orbit' ? 'en órbita, ' + where : 'en misión'}`;

  // En el salto, a la mitad de tamaño y con la estela a tope: se alarga.
  const scale = scene === 'jump' ? JUMP_SCALE : SHIP_SCALE;
  const big = scene === 'jump' ? 1.65 : 1, n1 = (v) => +v.toFixed(1);
  const exh = scene === 'home' ? '' : H.exh(m.engines.lv, big).map(([x, y, rx, ry, back]) => `<ellipse cx="${x}" cy="${n1(back ? y + ry - ry / big : y)}" rx="${n1(rx)}" ry="${n1(ry)}" fill="url(#exhG)"/>`).join('');
  const eng = `<g opacity="${op('engines')}">${exh}${H.engines}</g>`;
  let body = `<g transform="translate(150 150) scale(${scale}) translate(-150 -150)">`;
  // Cada sistema construido añade una pieza visible. Eso sí se nota, a
  // diferencia del 12 % de escala que crecía el casco antes.
  // En el sistema los motores están apagados: la nave espera a que hagas algo.
  body += (H.wrap ? `<g transform="translate(${H.wrap[0]} ${H.wrap[1]}) scale(${H.wrap[2]})">` : '<g>') + (H.under || '') + (H.top ? '' : eng) + H.hull + (H.top ? eng : '');
  body += `<g opacity="${op('bridge')}">${H.bridge}</g>`;
  body += `<g opacity="${op('comms')}">${H.comms(m.comms.lv)}</g>`;
  // Camarotes: un ojo de buey por litera, las de serie incluidas
  body += `<g opacity="${op('quarters')}">${H.quarters(V.berths)}</g>`;
  body += `<g opacity="${op('cargo')}">${H.cargo(m.cargo.lv)}</g>`;
  body += H.pods(PODS.map(k => m[k].lv)).map((p, i) => `<g opacity="${op(PODS[i])}">${p}</g>`).join('');
  body += '</g></g>';

  // El salto: dos capas (el túnel detrás, la nave delante) para poder inclinar solo
  // la nave con CSS 3D; un <g> dentro de un <svg> no admite perspective().
  if (scene === 'jump') return `<div class="jump-art"><svg viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${shipBackdrop('jump', V.system)}</svg><svg viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice" class="jump-ship" role="img" aria-label="${aria}"><defs>${DEFS}</defs>${body}</svg></div>`;

  return `<svg viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice" class="block w-full h-auto sm:h-full" role="img" aria-label="${aria}">
  <defs>${DEFS}${SKY}</defs>
  <circle cx="150" cy="150" r="128" fill="url(#skyG)"/>${shipBackdrop(scene, V.system)}${body}</svg>`;
}
