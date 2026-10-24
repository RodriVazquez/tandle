import { useEffect, useRef, useSyncExternalStore } from "react";
import { io } from "socket.io-client";
import { useMe } from "./api.js";

// Un único socket para toda la app. Se conecta sólo con un usuario verificado: el servidor
// autentica el handshake con la misma cookie de sesión que las requests HTTP.
export const socket = io({ autoConnect: false, withCredentials: true });

// Diferencia entre el reloj del servidor y el local (ms). El servidor es la autoridad del
// tiempo: cada payload con `serverNow` la actualiza. Binding vivo: leela al usarla.
export let serverOffsetMs = 0;

// También lo usan las respuestas por ack que traen serverNow (onAny sólo ve eventos).
export function syncServerClock(now) {
  if (typeof now === "number") {
    serverOffsetMs = now - Date.now();
  }
}

socket.onAny((_event, payload) => syncServerClock(payload?.serverNow));

// Hora actual según el reloj del servidor (ms epoch).
export function serverNow() {
  return Date.now() + serverOffsetMs;
}

function subscribeConnection(listener) {
  socket.on("connect", listener);
  socket.on("disconnect", listener);
  return () => {
    socket.off("connect", listener);
    socket.off("disconnect", listener);
  };
}

// true mientras el socket está conectado; re-renderiza al conectar y al desconectar.
export function useSocketConnected() {
  return useSyncExternalStore(subscribeConnection, () => socket.connected);
}

let connectedUserId = null;

// Dueño del ciclo de vida del socket. Lo llama RealtimeRoot; montarlo más de una vez no duplica
// conexiones. Si cambia el usuario (logout + login con otra cuenta) reconecta con la nueva sesión.
export function useRealtime() {
  const { data: me } = useMe();
  const userId = me?.emailVerified ? me.id : null;

  useEffect(() => {
    if (userId === null) {
      if (me === null && socket.connected) {
        socket.disconnect();
      }
      if (me === null) {
        connectedUserId = null;
      }
      return;
    }
    if (connectedUserId !== userId) {
      socket.disconnect();
      connectedUserId = userId;
    }
    if (!socket.connected) {
      socket.connect();
    }
  }, [userId, me]);
}

// Suscribe `handler` a un evento mientras el componente está montado. El handler más reciente
// se lee por ref: re-renderizar no re-suscribe.
export function useSocketEvent(event, handler) {
  const latest = useRef(handler);
  latest.current = handler;

  useEffect(() => {
    const listener = (payload) => latest.current(payload);
    socket.on(event, listener);
    return () => {
      socket.off(event, listener);
    };
  }, [event]);
}

// Emite con ack; resuelve con la respuesta del servidor ({ ok, ... }).
export function emitWithAck(event, payload) {
  return new Promise((resolve) => {
    socket.emit(event, payload, resolve);
  });
}
