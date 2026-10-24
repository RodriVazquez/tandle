import http from "node:http";
import { createApp } from "./app.js";
import { config } from "./config.js";
import { db } from "./db.js";
import { attachRealtime } from "./realtime/io.js";

// La presencia y los relojes de sesión viven en memoria y se perdieron con el reinicio:
// las sesiones que quedaron abiertas no pueden seguir.
const orphans = await db.raw(
  `update tandem_sessions set ended_at = now(), end_reason = 'partner_disconnected'
   where ended_at is null`,
);
console.log(
  JSON.stringify({ level: "info", msg: "orphan_sessions_closed", count: orphans.rowCount }),
);

const app = createApp();
const server = http.createServer(app);
const io = attachRealtime(server, app);

server.listen(config.port, () => {
  console.log(JSON.stringify({ level: "info", msg: "server_listening", port: config.port }));
});

function shutdown() {
  // io.close cierra los sockets y también el servidor HTTP.
  io.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 2000).unref();
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
