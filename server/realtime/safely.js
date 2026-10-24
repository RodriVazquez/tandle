// Los listeners async de sockets y del bus de eventos no tienen quién capture sus errores: se
// loguean acá en vez de quedar como promesas rechazadas sin manejar.
export function safely(handler) {
  return (...args) => {
    Promise.resolve()
      .then(() => handler(...args))
      .catch((error) => {
        console.error(
          JSON.stringify({ level: "error", msg: "realtime_handler_failed", error: error.message }),
        );
      });
  };
}

// Responde un ack si el cliente pidió uno.
export function reply(ack, payload) {
  if (typeof ack === "function") {
    ack(payload);
  }
}

export function replyError(ack, code) {
  reply(ack, { ok: false, error: { code } });
}
