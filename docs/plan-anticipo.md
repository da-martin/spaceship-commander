# Comercio: Anticipo en lugar de Buen contrato

Sustituye la habilidad de Comercio en misión (docs/plan-misiones-rutas.md, fase E).

## Por qué

**Buen contrato** (+10 % de ¢ en la recompensa) repite lo que ya hacen la Bodega (`cargoMult`) y el pasivo de Navegación (+% de ¢ al cobrar). Además no pide ninguna decisión: siempre se puede usar, siempre conviene y da igual cuándo.

**Anticipo** juega con el *cuándo*: cobras ahora parte de la recompensa a cambio de cobrar un poco menos en total. Sirve para mejorar o reparar un módulo antes de una noche peligrosa, contratar a alguien o comprar material en un día de buen precio.

## La regla

- **Al usarla:** cobras ya el **30 %** de los ¢ de la recompensa (`ADVANCE = 0.3`). Se calcula sobre la recompensa base, `c.reward.mc`, sin Bodega, Navegación ni rapidez.
- **Al cobrar:** se descuenta el anticipo **más un 20 %** de comisión (`ADVANCE_FEE = 0.2`). Lo que se descuenta se fija al usarla: `due = ceil(anticipo × 1,2)`.
- **En total:** cobras un 6 % de la recompensa base menos (0,3 × 0,2). Bodega, Navegación y la bonificación de rapidez se siguen aplicando a la recompensa entera, como siempre.
- 1 por misión, como Buen contrato. El efecto es el mismo con cualquier nivel.

| Misión | Recompensa base | Anticipo | Al cobrar se descuenta | Coste |
|---|---|---|---|---|
| Corta, normal | 180 ¢ | 54 ¢ | 65 ¢ | 11 ¢ |
| Media, normal | 360 ¢ | 108 ¢ | 130 ¢ | 22 ¢ |
| Larga, normal | 720 ¢ | 216 ¢ | 260 ¢ | 44 ¢ |
| Larga, difícil | 936 ¢ | 281 ¢ | 338 ¢ | 57 ¢ |

**Por qué una comisión fija** y no «el anticipo se cobra sin Bodega ni Navegación»: así el coste se ve antes de pulsar, es siempre el mismo y no castiga a quien ha mejorado la Bodega o tiene un buen navegante.

## Cuándo se puede usar

Las mismas condiciones que el resto de habilidades: misión sin plazo, aceptada y con alguien de Comercio a bordo trabajando. También vale en los capítulos en grupo, donde la paga de cada uno es la suya.

No se bloquea por el avance. Usarla cerca del final casi no tiene sentido, pero la comisión ya lo desaconseja, y a veces hace falta el dinero ya (por ejemplo, para reparar antes del impacto de esta noche).

## Cómo se salda

Todo final de misión salda el anticipo:

| Cómo acaba | Qué pasa |
|---|---|
| **Completada**, sola o en grupo | Se cobra la recompensa entera menos `due`. |
| **Cancelada cobrando la parte hecha** (zarpar en un salto, salir a un capítulo en grupo) | Se cobra la parte hecha menos `due`. Si no llega, la diferencia sale del monedero. |
| **Abandonada** | No se cobra nada, así que `due` sale entero del monedero. |
| **Capítulo en grupo que se acaba sin ti** (`dropChapter`: abandonan todos, te expulsan de la alianza…) | `due` sale del monedero, y si no llega, pagas lo que tengas. Sin daño a la reputación: no siempre depende de ti. |

**Si no llega el monedero**, en los casos voluntarios (abandonar, zarpar, salir a un capítulo): pagas lo que tengas y la **reputación queda dañada** `REP_DAYS` días, como al fallar una urgente. Mientras dura, la señal llega a la mitad y no hay urgentes. Así no se puede cobrar el anticipo, gastarlo y abandonar sin consecuencias.

## Interfaz

- **Tarjeta de Comercio** en «Tripulación en misión», con la cifra exacta antes de usarla: «Te adelantan 108 ¢ · al cobrar se descuentan 130 ¢».
- **Después de usarla**, bajo la barra, como la línea del Doble turno: «Anticipo cobrado: al terminar se descuentan 130 ¢».
- **Recompensa del panel:** «360 ¢ · −130 ¢ de anticipo».
- **Abandonar:** con anticipo, el segundo toque avisa: «¿Abandonar? Devuelves 130 ¢ del anticipo». Si el monedero no llega, añade: «y la reputación quedará dañada».
- **Bitácora:**
  - Al usarla: «Ana Ruiz usa Anticipo: +108 ¢ ahora; al cobrar se descuentan 130 ¢».
  - Al cobrar, en la línea de la recompensa: «Anticipo devuelto: −130 ¢».
- **Toast:** el de siempre de las habilidades.
- **Novedad del juego** en la bitácora explicando el cambio de Buen contrato a Anticipo.

## Datos

Un campo nuevo en el contrato, solo después de usarla:

```js
advance: {mc: 108, due: 130}   // lo adelantado y lo que se descuenta al cobrar
```

- `store.js` (`sized()`) lo normaliza: enteros finitos con `0 < mc ≤ due`. Si no, fuera.
- `used: ['trader']` sigue marcando que ya se gastó.
- Las misiones en curso que ya usaron Buen contrato conservan su recompensa subida y no traen `advance`: no hace falta migrar nada.

## Cambios en el código

| Dónde | Qué |
|---|---|
| `config.js` | `ABILITIES.trader`: `{name:'Anticipo', desc:'Cobras ya el 30 % de los ¢; al terminar se descuenta con un 20 % más', once:true}`. `GOOD_DEAL` → `ADVANCE = 0.3`, `ADVANCE_FEE = 0.2`. |
| `core/abilities.js` | `EFFECTS.trader`: `mc = round(c.reward.mc × ADVANCE)`, `due = ceil(mc × (1 + ADVANCE_FEE))`, `addW('mc', mc)`, `earn(mc, 'mission')` y `c.advance = {mc, due}`. Un helper `advanceQuote(c)` da las cifras para la tarjeta antes de usarla. |
| `core/missions.js` | `finishContract()` resta `c.advance.due` de lo cobrado. Si el resultado es negativo, cobra 0 y llama a `settleAdvance(resto)`. Devuelve `p.advance = due` para la bitácora. Así lo heredan la misión completada, el capítulo en grupo, el salto y la salida a capítulo sin tocar esos sitios. |
| `core/missions.js` | `settleAdvance(n, {voluntary})`: paga `min(n, monedero)` con `subW` y `spend(…, 'debt')` (va a «Deudas» del libro). Si falta y es voluntario, daña la reputación (`repUntil`) sin sumar a `stats.urgentFails`. Devuelve `{paid, short}`. |
| `ui/actions.js` | `abandonContract()`: antes de `contract = null`, `settleAdvance(c.advance.due, {voluntary: true})`. Aviso en la confirmación y en el toast. |
| `core/chapters.js` | `dropChapter()`: `settleAdvance(c.advance.due, {voluntary: false})`. |
| `ui/ship-view.js` | Cifras en la tarjeta de Comercio, la línea bajo la barra y el descuento en la recompensa. |
| `docs/plan-misiones-rutas.md` | La fila de Comercio y su detalle apuntan aquí. |

## Pruebas (`test/abilities.test.js`)

- **Al usarla:** suma el 30 % de la recompensa base al monedero y al libro (Misiones), guarda `advance` y la gasta (1 por misión). La recompensa base no cambia.
- **Al completar:** se cobra lo de siempre (con Bodega, Navegación y rapidez) menos `due`. En total, un 6 % de la base menos que sin anticipo.
- **Capítulo en grupo:** al terminar, se descuenta igual.
- **Cancelada con poca parte hecha** (salto): la diferencia sale del monedero.
- **Abandonar con monedero suficiente:** paga `due` y la reputación no cambia.
- **Abandonar sin monedero suficiente:** paga lo que hay y la reputación queda dañada `REP_DAYS` días, sin sumar a `urgentFails`.
- **`dropChapter` sin monedero suficiente:** paga lo que hay, sin daño a la reputación.
- **La siguiente misión** no trae `advance` y la habilidad vuelve a estar lista.
- **`store.js`:** descarta `advance` mal formado.

## Por decidir

1. **¿30 % y 20 %?** Con estos números, una misión media adelanta 108 ¢: casi dos mejoras de nivel 1 (60 ¢) o casi la mitad de una de nivel 3 (250 ¢). Si se queda corto, 40 % y 20 % da 144 ¢ y cuesta un 8 %.
2. **¿Que el nivel abarate la comisión?** Por ejemplo, 20/15/10/5 % de Aprendiz a Élite. Hoy el nivel solo acorta la recarga, y en las de 1 por misión no hace nada. Esto le daría sentido, pero rompe la regla de que «el efecto es el mismo con cualquier nivel».
3. **¿La reputación es castigo suficiente** si abandonas sin poder devolverlo? La alternativa es dejarlo como deuda pendiente (como los sueldos sin pagar) que bloquea el tablón hasta saldarla. Es más justo, pero tiene más piezas.
