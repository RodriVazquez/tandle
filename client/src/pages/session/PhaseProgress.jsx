import { useEffect, useState } from "react";
import { serverNow } from "../../lib/socket.js";

const TICK_MS = 1000;

function fraction(from, to) {
  if (!(to > from)) {
    return 0;
  }
  return Math.min(1, Math.max(0, (serverNow() - from) / (to - from)));
}

// Barra de avance de la fase actual (de `from` a `to`, ms epoch del servidor).
export default function PhaseProgress({ from, to }) {
  const [value, setValue] = useState(() => fraction(from, to));

  useEffect(() => {
    setValue(fraction(from, to));
    const timer = setInterval(() => setValue(fraction(from, to)), TICK_MS);
    return () => clearInterval(timer);
  }, [from, to]);

  return (
    <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-track">
      <div
        className="h-full origin-left rounded-full bg-on-session-head transition-transform duration-1000 ease-linear"
        style={{ transform: `scaleX(${value})` }}
      />
    </div>
  );
}
