import birrete from "../../assets/decoraciones/birrete_1.svg";
import { CHARACTERS } from "../../components/characters.js";
import PokeImage from "../../components/PokeImage.jsx";

// Dónde va el birrete en cada personaje (en % del personaje): la copa apoyada sobre la parte más
// alta de la cabeza (Ceri la tiene a la izquierda) y un giro que acompaña la forma.
const CAP_FIT = {
  auri: "top-[-32%] left-[11%] w-[72%] -rotate-345",
  eden: "top-[-40%] left-[29%] w-[68%] rotate-35",
  ceri: "top-[-37%] left-[-19%] w-[66%] -rotate-4",
};
const CAP_DEFAULT = "top-[-30%] left-[10%] w-[72%] -rotate-4";

// Personaje con birrete de graduación. El birrete va apoyado sobre la cabeza y flota junto con él;
// el personaje rebota al pasar el cursor, como en el resto de la app.
export default function GradCharacter({ character, className = "", float = "tm-float-soft-a" }) {
  return (
    <div aria-hidden="true" className={`absolute ${className}`}>
      <div className={`relative ${float}`}>
        {/* [--tm-float:none]: la flotación va en el contenedor; si la imagen la heredara, el rebote
            la reiniciaría y al terminar cortaría de golpe. */}
        <PokeImage src={CHARACTERS[character]} className="block h-auto w-full [--tm-float:none]" />
        <img
          src={birrete}
          alt=""
          className={`pointer-events-none absolute max-w-none ${CAP_FIT[character] ?? CAP_DEFAULT}`}
        />
      </div>
    </div>
  );
}
