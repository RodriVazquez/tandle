import { useState } from "react";
import buzon from "../../assets/decoraciones/buzon.svg";

// Buzón detrás de Zeli: se sacude al hacerle clic (sólo decorativo; animación tm-shake).
export default function Mailbox() {
  const [shaking, setShaking] = useState(false);
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: es sólo decorativo, no una acción.
    // biome-ignore lint/a11y/useKeyWithClickEvents: es sólo decorativo, no una acción.
    <img
      src={buzon}
      alt=""
      data-shaking={shaking || undefined}
      onClick={() => setShaking(true)}
      onAnimationEnd={(event) => {
        if (event.animationName === "mailbox-shake") {
          setShaking(false);
        }
      }}
      className="absolute -top-[14%] left-[72%] w-[64%] max-w-none cursor-pointer rotate-3 tm-shake"
    />
  );
}
