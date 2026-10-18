# Tandem Match — instrucciones para agentes

App web mobile-first de intercambio de idiomas español↔inglés (React + Vite, Express 5,
Socket.IO, Knex + PostgreSQL), en JavaScript ESM sin TypeScript. Shell: bash.

**Regla dura:** nunca ejecutes comandos de git que escriban (add, commit, push, tag, reset,
checkout…) ni `gh`. Al terminar un paso, marcá la tarea en tasks.json, mostrá los comandos sugeridos
al equipo y esperá.
El Bootstrap de §10 lo ejecuta una persona del equipo; el agente nunca lo corre.

## Comandos

| Tarea | Comando |
|---|---|
| Instalar | `npm install` |
| Dev | `npm run dev` (http://localhost:5173) |
| Build / arrancar | `npm run build` · `npm start` · `npm run smoke` |
| Lint / formato | `npm run lint` · `npm run format` |
| Tests | `npm run db:test:prepare && npm test` |
| E2E | `npm run db:test:prepare && npm run test:e2e` |
| Base local | `npm run db:up` · `npm run db:migrate` · `npm run db:seed` |
| Gate completo | `npm run ci` |

## No negociable

1. `.env`, secretos y `client/dist/` nunca entran al repo (los ignora `.gitignore`; `.env.example` sí).
2. Nunca edites una migración que ya corrió: agregá una nueva.
3. `@anthropic-ai/sdk` se importa sólo en `server/ai/gateway.js`; los tests nunca llaman a la API.
4. Una sola instancia del servidor: presencia e invitaciones viven en memoria.
5. La autorización se chequea en el servidor en cada request y cada evento de socket.
6. Nunca marques una tarea como hecha con un gate en rojo ni edites un comando `verify`.
7. Nada de los "No-objetivos" del blueprint (§1) se construye.

Orden de trabajo: `blueprints/tandem-match/tasks.json` + `blueprints/tandem-match/epics/`. Al
terminar cada tarea: marcala `done`, mostrá al equipo el `git add -A && git commit` y el
`git tag step-NN-<slug>` sugeridos (los ejecuta el equipo, no el agente) y esperá.
Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>`
(sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá.
No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga.
Arquitectura completa, límites entre capas y tokens de diseño: `CLAUDE.md` en este directorio.
