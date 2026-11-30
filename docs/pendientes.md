# Pendientes

Tareas anotadas para más adelante. Al hacer una, se borra de aquí (el detalle va a su plan).

## Decidir el cambio de nave

Cómo, cuándo y por cuántos ¢ se cambia de casco. Los cascos y cómo se desbloquean ya están en docs/plan-naves.md («Por decidir»).

## Revisar las habilidades de Navegación

Lo que hay ahora:

- **Pasiva** (`ROLES.navigator`, `config.js`): +15/25/40/55 % de ¢ al cobrar misiones, según el nivel. Se aplica en `finishContract()`.
- **En misión**: Rumbo alternativo (`ABILITIES.navigator`): +3 puntos de avance, 1 por misión (docs/plan-misiones-rutas.md, fase E).

Para mirar:

- La pasiva tiene el mismo problema que tenía Buen contrato (docs/plan-anticipo.md): más ¢ en la recompensa, que ya da la Bodega (`cargoMult`).
- Rumbo alternativo es un número fijo sin decisión: siempre conviene y da casi igual cuándo usarlo.
- Navegación encaja con las rutas por etapas (tramos, cartas, puntos de ruta) y con los saltos, que de momento no usa.
