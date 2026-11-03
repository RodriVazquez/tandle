import carta from "../../assets/decoraciones/carta.svg";
import cartaAbierta from "../../assets/decoraciones/carta_abierta.svg";
import cartaAzul from "../../assets/decoraciones/carta_azul.svg";
import cartaSobre from "../../assets/decoraciones/carta_sobre.svg";
import zeliAnteojos from "../../assets/personajes/zeli_anteojos.svg";
import LooseLetter from "./LooseLetter.jsx";
import Mailbox from "./Mailbox.jsx";

// Cartitas chicas alrededor de Zeli (posiciones relativas a su bloque).
const LETTERS = [
  {
    src: cartaSobre,
    place: "left-[2%] top-[4%] w-[27%]",
    tilt: "-rotate-12 tm-float-soft-a",
    hover: "hover:-translate-y-2 hover:-rotate-6",
  },
  {
    src: cartaAzul,
    place: "right-[-10%] bottom-[8%] w-[22%]",
    tilt: "rotate-9 tm-float-soft-b",
    hover: "hover:-translate-y-1.5 hover:rotate-8",
  },
  {
    src: cartaAbierta,
    place: "left-[30%] -top-[14%] w-[24%]",
    tilt: "-rotate-3 tm-float-soft-a",
    hover: "hover:translate-x-1.5 hover:-translate-y-1.5 hover:rotate-5",
  },
];

// Zeli con anteojos leyendo la carta: Zeli arriba a la derecha (espejado, para que mire hacia
// abajo a la izquierda) y la carta apenas inclinada abajo a la izquierda. Ambos flotan, y las
// cartitas chicas revolotean alrededor. Con `mailbox`, el buzón queda detrás, a la derecha.
export default function ReadingZeli({ className = "", mailbox = false }) {
  return (
    <div aria-hidden="true" className={`relative aspect-square ${className}`}>
      {mailbox && <Mailbox />}
      {LETTERS.map(({ src, place, tilt, hover }) => (
        <LooseLetter key={src} src={src} tilt={tilt} hover={hover} className={place} />
      ))}
      <div className="pointer-events-none absolute top-0 right-0 w-[72%] -scale-x-100">
        <img src={zeliAnteojos} alt="" className="pointer-events-none w-full rotate-6 tm-float-a" />
      </div>
      <LooseLetter
        src={carta}
        tilt="-rotate-8 tm-float-soft-b"
        hover="hover:-translate-y-2 hover:-rotate-4"
        className="bottom-[2%] left-[-2%] w-[46%]"
      />
    </div>
  );
}
