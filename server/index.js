import http from "node:http";
import { createApp } from "./app.js";
import { config } from "./config.js";
import { attachRealtime } from "./realtime/io.js";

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
