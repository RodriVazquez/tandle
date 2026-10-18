import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";

// Smoke test del punto de entrada: arranca `node server/index.js`, comprueba /api/health,
// el SPA en / y en una ruta profunda, y apaga el servidor. Funciona igual en Git Bash y Linux.
const port = process.env.SMOKE_PORT ?? "3199";
const baseUrl = `http://127.0.0.1:${port}`;

const server = spawn(process.execPath, ["server/index.js"], {
  env: {
    ...process.env,
    PORT: port,
  },
  stdio: "inherit",
});

let exited = false;
server.on("exit", () => {
  exited = true;
});

async function fetchOrNull(path) {
  try {
    return await fetch(`${baseUrl}${path}`);
  } catch {
    return null;
  }
}

async function waitForHealth() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    if (exited) {
      throw new Error("el servidor termino antes de responder");
    }
    const res = await fetchOrNull("/api/health");
    if (res) {
      return res;
    }
    await delay(500);
  }
  throw new Error("el servidor no respondio /api/health en 30 s");
}

async function expectSpaHtml(path) {
  const res = await fetch(`${baseUrl}${path}`);
  const body = await res.text();
  if (res.status !== 200 || !body.includes('<div id="root">')) {
    throw new Error(`${path} respondio ${res.status} sin <div id="root">`);
  }
}

async function main() {
  const health = await waitForHealth();
  const body = await health.json();
  if (health.status !== 200 || body?.data?.ok !== true) {
    throw new Error(`/api/health respondio ${health.status}: ${JSON.stringify(body)}`);
  }
  await expectSpaHtml("/");
  await expectSpaHtml("/descubrir");
}

try {
  await main();
  console.log("smoke: OK");
  server.kill();
} catch (error) {
  console.error(`smoke: FALLO - ${error.message}`);
  server.kill();
  process.exitCode = 1;
}
