# Reparto escalonado de los cascos por rango

Los cinco cascos que se desbloquean por rango pasan a repartirse **2 + 2 + 1** para que haya un premio en cada ascenso relevante y no se acumulen tres en Capitán de fragata.

No se crean cascos nuevos, no se tocan los de historia, y tampoco cambian los precios, los tiempos del muelle ni las especialidades.

## Reparto

| Rango | Méritos | Cascos | Antes |
|---|---|---|---|
| Capitán de corbeta | 900 | **Halcón** y **Sombra** | Los dos en Capitán de fragata |
| Capitán de fragata | 1500 | **Dardo** y **Mantis** | Dardo en Capitán de navío; Mantis se queda |
| Capitán de navío | 2400 | **Mula** | Mula en Comodoro |
| Comodoro | 3700 | — | Mula |

- Los cinco cascos que hoy dependen del rango son justo los que pide el reparto, así que no hace falta añadir ninguno ni mover un casco de historia.
- Todos los desbloqueos **se adelantan o se quedan igual**: ninguno se retrasa. Una partida guardada no pierde acceso a nada.
- **Comodoro deja de desbloquear un casco.** El rango sigue dando méritos y su ascenso, pero el hueco queda libre por si más adelante se añade otro casco por rango ahí.
- El orden va de ligero a pesado: primero los dos cascos ligeros (corto alcance y reconocimiento/patrulla), después el salto militar (medias y patrulla/escolta) y al final el carguero.

## Cambios en el código

Todo el reparto está en `public/js/config.js`. `core/hulls.js` ya lee `HULLS[id].unlock.rank` y muestra lo que falta, así que no necesita cambios.

| Casco | `unlock.rank` nuevo |
|---|---|
| `halcon` | `'Capitán de corbeta'` |
| `sombra` | `'Capitán de corbeta'` |
| `dardo` | `'Capitán de fragata'` |
| `mantis` | `'Capitán de fragata'` (sin cambios) |
| `mula` | `'Capitán de navío'` |

- `mc`, `spec` y `reactor` se quedan como están: la Mula sigue siendo la de misiones fáciles por 1000 ¢.
- Las partidas guardadas no se migran. `hullLock()` calcula el desbloqueo con los méritos actuales y `ownsHull()` mantiene desbloqueado cualquier casco ya pagado aunque bajen los méritos. Un jugador que ya tenga el Dardo o la Mula no los pierde.

## Novedades del juego

Hay dos novedades de 2026-12 que describen el reparto antiguo y hay que corregirlas en el mismo lanzamiento:

- `hulls-2026-12`: la línea que dice que el Halcón y la Sombra salen en Capitán de fragata pasa a **Capitán de corbeta**.
- `hulls-dardo-mantis-mula-2026-12`: queda así:
  - «Halcón y Sombra: al llegar a Capitán de corbeta.»
  - «Dardo y Mantis: al llegar a Capitán de fragata.»
  - «Mula: al llegar a Capitán de navío.»

Si al implementarlo esas novedades ya se han publicado, no se reescriben: se añade una novedad nueva con el reparto final (`hulls-ranks-2026-12`) y las antiguas se retiran de la bitácora con `WITHDRAWN_UPDATES`, como ya se hizo con la de Aquerón.

## Documentación

`docs/plan-naves.md`:

- En la tabla «Cascos que se desbloquean», añadir Mantis, Dardo y Mula (hoy solo están Halcón y Sombra) y poner el rango nuevo a cada uno.
- En el ejemplo de casco bloqueado, cambiar «Llega a Capitán de fragata · te faltan 340 méritos» por un ejemplo de Capitán de corbeta.
- En la tabla de precios, la fila «Halcón o Sombra (por rango)» pasa a «Halcón, Sombra, Mantis, Dardo o Mula (por rango)».

## Pruebas

`test/hulls.test.js`:

- Sustituir el test «Mantis se desbloquea al llegar a Capitán de fragata; Dardo y Mula por rango…» por comprobaciones de los tres escalones:
  - **Capitán de corbeta (900):** Halcón y Sombra desbloqueados. Justo por debajo siguen bloqueados y `hullLock()` devuelve `{ kind: 'rank', rank: 'Capitán de corbeta', need }` con los méritos que faltan.
  - **Capitán de fragata (1500):** Dardo y Mantis desbloqueados.
  - **Capitán de navío (2400):** Mula desbloqueada.
- Comprobar los límites exactos: 899/900, 1499/1500 y 2399/2400.
- Mantener el caso de que un casco ya pagado no se vuelve a bloquear si bajan los méritos.
- El Yunque sigue siendo el único secreto y su desbloqueo por historia no cambia.

`test/refit.test.js` no necesita cambios: usa Capitán de fragata para probar el Halcón, que ahora se desbloquea antes y sigue cumpliendo el umbral. No comprueba Dardo ni Mula.

`test/day.test.js` compara las novedades con `UPDATES`, sin contar entradas fijas, así que una novedad nueva o corregida no rompe nada.

## Comprobación

- `npm test`.
- Manual, en el Muelle con distintos `cmd.xp`:
  - 900: Halcón y Sombra disponibles; Dardo, Mantis y Mula bloqueados con el texto «Te faltan N méritos».
  - 1500: también Dardo y Mantis.
  - 2400: también Mula.
  - Una partida antigua con la Mula pagada la conserva aunque los méritos estén por debajo de 2400.

## Fuera de alcance

- Cascos nuevos y cambios en los cascos de historia (Halo, Bastión, Tridente, Arca y Yunque).
- Precios, tiempos del muelle orbital, especialidades y carácter de cada casco.
- Volver a llenar el hueco de Comodoro con otro casco.
