import { useCallback, useEffect, useState } from "react";
import { api } from "../../lib/api.js";
import { emitWithAck, syncServerClock, useSocketEvent } from "../../lib/socket.js";

function appendUnique(messages, message) {
  return messages.some((item) => item.id === message.id) ? messages : [...messages, message];
}

// Estado de una sesión tándem. `state` tiene la forma de session:state (§5):
// { session, messages, serverNow }. Se une al montar y cada vez que el socket reconecta.
export function useSession(sessionId) {
  const [state, setState] = useState(null);
  const [ended, setEnded] = useState(null); // { reason }
  const [error, setError] = useState(null); // código del ack
  const [partnerAway, setPartnerAway] = useState(null); // { graceEndsAt }
  const [extendPrompt, setExtendPrompt] = useState(null); // { deadline, accepted }

  const join = useCallback(async () => {
    const ack = await emitWithAck("session:join", { sessionId });
    if (ack?.ok) {
      syncServerClock(ack.state.serverNow);
      setState(ack.state);
      setError(null);
      return;
    }
    if (ack?.error?.code === "SESSION_ENDED") {
      // Ya terminó (por ejemplo, recargó tarde): el motivo sale de la API.
      try {
        const data = await api.get(`/api/sessions/${sessionId}`);
        setEnded({ reason: data.session.endReason });
      } catch {
        setError("SESSION_ENDED");
      }
      return;
    }
    setError(ack?.error?.code ?? "INTERNAL");
  }, [sessionId]);

  useEffect(() => {
    setState(null);
    setEnded(null);
    setError(null);
    setPartnerAway(null);
    setExtendPrompt(null);
    join();
  }, [join]);

  useSocketEvent("connect", join);

  const isThisSession = (payload) => payload?.sessionId === sessionId;

  useSocketEvent("session:state", (payload) => {
    if (payload.session.id === sessionId) {
      setState(payload);
    }
  });
  useSocketEvent("session:message", ({ message }) => {
    if (message.sessionId === sessionId) {
      setState((current) =>
        current ? { ...current, messages: appendUnique(current.messages, message) } : current,
      );
    }
  });
  useSocketEvent("session:phase", ({ phase, helperId }) => {
    setState((current) =>
      current ? { ...current, session: { ...current.session, phase, helperId } } : current,
    );
  });
  useSocketEvent("session:partner-disconnected", ({ graceEndsAt }) =>
    setPartnerAway({ graceEndsAt }),
  );
  useSocketEvent("session:partner-reconnected", () => setPartnerAway(null));
  useSocketEvent("session:ended", (payload) => {
    if (isThisSession(payload)) {
      setPartnerAway(null);
      setExtendPrompt(null);
      setEnded({ reason: payload.reason });
    }
  });
  useSocketEvent("session:extend-prompt", (payload) => {
    if (isThisSession(payload)) {
      setExtendPrompt({ deadline: payload.deadline, accepted: false });
    }
  });
  useSocketEvent("session:extended", (payload) => {
    if (isThisSession(payload)) {
      setExtendPrompt(null);
      setState((current) =>
        current ? { ...current, session: { ...current.session, extended: true } } : current,
      );
    }
  });

  async function respondExtension(accept) {
    const ack = await emitWithAck("session:extend-response", { sessionId, accept });
    if (ack?.ok && accept) {
      setExtendPrompt((current) => (current ? { ...current, accepted: true } : current));
    }
    return ack;
  }

  // Mensajes que llegan por otra vía (la respuesta HTTP de una nota de voz).
  function addMessage(message) {
    setState((current) =>
      current ? { ...current, messages: appendUnique(current.messages, message) } : current,
    );
  }

  async function send(body) {
    const ack = await emitWithAck("session:message", { sessionId, body });
    if (ack?.ok) {
      setState((current) =>
        current ? { ...current, messages: appendUnique(current.messages, ack.message) } : current,
      );
    }
    return ack;
  }

  function leave() {
    return emitWithAck("session:leave", { sessionId });
  }

  return {
    state,
    ended,
    error,
    partnerAway,
    extendPrompt,
    send,
    leave,
    respondExtension,
    addMessage,
  };
}
