---
description: Git y GitHub los opera sólo el equipo; el agente nunca escribe en el repositorio
---

# Git y GitHub: sólo el equipo

Regla dura, sin excepciones:

- Nunca ejecutes comandos de git que escriban (`add`, `commit`, `push`, `tag`, `reset`, `checkout`,
  `switch`, `restore`, `merge`, `rebase`, `branch`, `stash`, `init`, `remote`, `clean`) ni `gh`.
  `.claude/settings.json` los deniega; no busques otra forma de correrlos.
- Sólo lectura permitida: `git status`, `git diff`, `git log`, `git ls-files`, `git check-ignore`,
  `git rev-parse`.
- Al terminar un paso: con el último Verify en verde, marcá la tarea `"done"` en
  `blueprints/tandem-match/tasks.json`, mostrá al equipo los comandos sugeridos del bloque
  Checkpoint (`git add -A && git commit -m "step NN: <slug> (<id>)"` y `git tag step-NN-<slug>`)
  y **esperá**. Seguí con el paso siguiente sólo cuando una persona te lo diga.
- Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>`
  (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá.
  No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga.
- Si un paso sale mal, no vuelvas atrás por tu cuenta: pedile al equipo que haga
  `git reset --hard step-NN-<slug>` (el tag del paso anterior) y esperá.
- Bloqueo (convención de los pasos 48 y 49): imprimí la línea `BLOQUEADO …`, agregala a §20.4 del
  blueprint y detenete. El commit con ese mensaje lo hace el equipo.
- `.github/workflows/ci.yml` (paso 50) es un archivo más: lo escribís, nunca lo pusheás.
- El Bootstrap de §10 lo ejecuta una persona del equipo; el agente nunca lo corre.
