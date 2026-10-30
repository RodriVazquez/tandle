import { useState } from "react";

// Imagen de personaje que rebota al pasar el cursor. El rebote siempre termina aunque el cursor
// salga enseguida, y si vuelve a entrar mientras rebota, no se reinicia: termina el que está.
export default function PokeImage({ className = "", ...props }) {
  const [poking, setPoking] = useState(false);
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: es sólo decorativo (alt=""), no una acción.
    <img
      {...props}
      alt=""
      data-poking={poking || undefined}
      onMouseEnter={() => setPoking(true)}
      onAnimationEnd={(event) => {
        if (event.animationName === "poke") {
          setPoking(false);
        }
      }}
      className={`tm-poke ${className}`}
    />
  );
}
