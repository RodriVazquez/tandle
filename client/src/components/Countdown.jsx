import { useEffect, useState } from "react";
import { serverNow } from "../lib/socket.js";

const TICK_MS = 250;

function remainingSeconds(deadline) {
  return Math.max(0, Math.ceil((deadline - serverNow()) / 1000));
}

export function formatClock(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

// Cuenta regresiva hasta `deadline` (ms epoch del servidor), corregida con el reloj del servidor.
export default function Countdown({ deadline, className }) {
  const [seconds, setSeconds] = useState(() => remainingSeconds(deadline));

  useEffect(() => {
    setSeconds(remainingSeconds(deadline));
    const timer = setInterval(() => setSeconds(remainingSeconds(deadline)), TICK_MS);
    return () => clearInterval(timer);
  }, [deadline]);

  return (
    <span className={className} aria-live="off">
      {formatClock(seconds)}
    </span>
  );
}
