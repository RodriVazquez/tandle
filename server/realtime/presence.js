// Presencia en memoria: una instancia por servidor (la crea attachRealtime), nunca estado de
// módulo. Nunca se guarda en Postgres. Una sola instancia del proceso (ver CLAUDE.md).
const HIDDEN_STATUSES = new Set(["hidden", "suspended", "deleted"]);

export function createPresence() {
  const users = new Map();

  function entry(userId) {
    let state = users.get(userId);
    if (!state) {
      state = { sockets: new Set(), manualBusy: false, inSession: false, accountStatus: "active" };
      users.set(userId, state);
    }
    return state;
  }

  function statusOf(userId) {
    const state = users.get(userId);
    if (!state || state.sockets.size === 0 || HIDDEN_STATUSES.has(state.accountStatus)) {
      return "offline";
    }
    if (state.manualBusy || state.inSession) {
      return "busy";
    }
    return "available";
  }

  function connect(userId, socketId, accountStatus = "active") {
    const state = entry(userId);
    state.sockets.add(socketId);
    state.accountStatus = accountStatus;
  }

  // Devuelve true si era el último socket del usuario.
  function disconnect(userId, socketId) {
    const state = users.get(userId);
    if (!state) {
      return false;
    }
    state.sockets.delete(socketId);
    if (state.sockets.size > 0) {
      return false;
    }
    // "No disponible" dura lo que la conexión; inSession lo maneja el motor de sesión.
    state.manualBusy = false;
    if (!state.inSession) {
      users.delete(userId);
    }
    return true;
  }

  function setManualBusy(userId, busy) {
    entry(userId).manualBusy = busy;
  }

  function setInSession(userId, inSession) {
    const state = entry(userId);
    state.inSession = inSession;
    // Terminó la sesión de alguien sin sockets: no queda nada que recordar.
    if (!inSession && state.sockets.size === 0) {
      users.delete(userId);
    }
  }

  function setAccountStatus(userId, status) {
    entry(userId).accountStatus = status;
  }

  return { connect, disconnect, setManualBusy, setInSession, setAccountStatus, statusOf };
}
