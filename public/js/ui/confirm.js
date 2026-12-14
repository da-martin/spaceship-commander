/* Confirmar con un segundo toque: el primero cambia el texto del botón
 * (`sure`) y lo resalta (`cls`); el segundo, antes de `ms`, ejecuta `fn`.
 * Si no llega, el botón vuelve a como estaba. Solo un botón espera a la vez:
 * armar otro desarma el anterior. Con `keep`, el aviso se añade debajo del
 * texto en vez de sustituirlo (las tarjetas de la ruta). */
let armed=null;   // {bt, reset} del botón que espera el segundo toque
export function wireConfirm(bt,sure,fn,cls,keep=false,ms=3000){
  const label=bt.innerHTML;
  let timer=0;
  const reset=()=>{ clearTimeout(timer); if(armed?.bt===bt) armed=null;
    if(bt.isConnected&&bt.dataset.sure){ delete bt.dataset.sure; bt.innerHTML=label; bt.classList.remove(...cls); } };
  bt.onclick=()=>{ if(bt.dataset.sure){ reset(); fn(); return; }
    if(armed&&armed.bt!==bt) armed.reset();
    bt.dataset.sure='1'; bt.classList.add(...cls); armed={bt,reset};
    if(keep) bt.insertAdjacentHTML('beforeend',`<div class="text-sm font-semibold text-amber-300 mt-1.5">${sure}</div>`); else bt.textContent=sure;
    timer=setTimeout(reset,ms); };
  return reset;
}
