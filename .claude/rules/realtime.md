---
description: Socket.IO, presencia, invitaciones y motor de sesión tándem
paths:
  - "server/realtime/**"
  - "client/src/lib/socket.js"
  - "client/src/pages/session/**"
---

# Realtime

- El servidor es la autoridad del reloj. Cada evento de sesión lleva `serverNow` (ms epoch); el
  cliente calcula `offset = serverNow - Date.now()` y dibuja la cuenta regresiva desde
  `phaseSwitchAt`/`scheduledEndAt`, nunca desde un temporizador local solo.
- Todos los tiempos vienen de `config.timings`. Prohibido `setTimeout`/`setInterval` con un número
  literal en `server/realtime/` (hay un test que lo busca).
- Presencia en memoria: `Map<userId, { sockets: Set, manualBusy }>`. `offline` sólo cuando se cierra
  el último socket del usuario. `hidden`, `suspended` y `deleted` se ven `offline`.
- Cada usuario está en la sala `user:<id>`; cada sesión en `session:<id>`. Las sugerencias ya no
  van por socket: se piden por HTTP (`POST /api/ai/suggestions`) y sólo las ve quien las pidió.
- Cada evento cliente→servidor valida su payload con zod y responde por ack:
  `{ ok: true, ... }` o `{ ok: false, error: { code } }`.
- Códigos de ack: `VALIDATION_ERROR`, `NOT_FRIENDS`, `NOT_AVAILABLE`, `INVITE_PENDING`,
  `INVITE_EXPIRED`, `NOT_PARTICIPANT`, `SESSION_ENDED`.
- Una transición de sesión (fin, extensión) se aplica una sola vez: chequeá el estado en memoria y
  usá `update ... where ended_at is null` para que una segunda llamada no haga nada.
- Al desconectarse el último socket de un participante arranca la gracia de reconexión; al volver,
  emití `session:state` con todos los mensajes y los timestamps del servidor.
- Videollamada (`server/realtime/calls.js`): sólo dentro de una sesión activa; cada evento `call:*` se
  valida (participante de esa sesión, si no `NOT_PARTICIPANT`) y se reenvía **sólo** a `user:<otro>`.
  Una llamada pendiente o activa por sesión (`CALL_BUSY`), una propuesta cada 10 s (`CALL_RATE_LIMITED`),
  vencimiento con `videoConfig.inviteTtlSec`. Los handlers se registran en `registerSessionHandlers`.
  Nunca se reciben ni guardan medios.
- Una sola instancia. Escalar a más requiere adaptador Redis + sticky sessions: fuera de alcance.
