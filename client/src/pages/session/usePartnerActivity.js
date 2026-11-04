import { useEffect, useRef, useState } from "react";
import { socket, useSocketEvent } from "../../lib/socket.js";

// Mientras dura, quien escribe o graba repite el aviso cada REFRESH_MS; si al compañero no le llega
// otro en EXPIRE_MS (dejó de escribir con texto en el campo, se cortó la conexión…), lo borra solo.
const REFRESH_MS = 2000;
const EXPIRE_MS = 5000;

let last = { sessionId: null, activity: "idle", at: 0 };

// Avisa al compañero "typing", "recording" o "idle". Repetir el mismo aviso dentro de REFRESH_MS no
// manda nada; "idle" sólo sale si antes se había avisado otra cosa.
export function reportActivity(sessionId, activity) {
  if (!sessionId) {
    return;
  }
  const now = Date.now();
  const same = last.sessionId === sessionId && last.activity === activity;
  if ((same && (activity === "idle" || now - last.at < REFRESH_MS)) || !socket.connected) {
    return;
  }
  if (activity === "idle" && last.sessionId !== sessionId) {
    return;
  }
  last = { sessionId, activity, at: now };
  socket.emit("session:activity", { sessionId, activity });
}

// Mientras `active` sea true repite `activity` (por ejemplo, mientras se graba una nota de voz) y al
// terminar avisa "idle".
export function useReportWhile(sessionId, activity, active) {
  useEffect(() => {
    if (!active) {
      return;
    }
    reportActivity(sessionId, activity);
    const timer = setInterval(() => reportActivity(sessionId, activity), REFRESH_MS);
    return () => {
      clearInterval(timer);
      reportActivity(sessionId, "idle");
    };
  }, [sessionId, activity, active]);
}

// Lo que está haciendo el compañero ahora: "typing", "recording" o null.
export function usePartnerActivity(sessionId, meId) {
  const [activity, setActivity] = useState(null);
  const timer = useRef(null);

  useSocketEvent("session:activity", (payload) => {
    if (payload.sessionId !== sessionId) {
      return;
    }
    clearTimeout(timer.current);
    if (payload.activity === "idle") {
      setActivity(null);
      return;
    }
    setActivity(payload.activity);
    timer.current = setTimeout(() => setActivity(null), EXPIRE_MS);
  });

  // Un mensaje nuevo del compañero termina su "escribiendo".
  useSocketEvent("session:message", ({ message }) => {
    if (message?.sessionId === sessionId && message.senderId !== meId) {
      clearTimeout(timer.current);
      setActivity(null);
    }
  });

  useEffect(() => () => clearTimeout(timer.current), []);
  return activity;
}
