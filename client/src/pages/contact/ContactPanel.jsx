import carta from "../../assets/decoraciones/carta.svg";
import cartaAbierta from "../../assets/decoraciones/carta_abierta.svg";
import cartaAzul from "../../assets/decoraciones/carta_azul.svg";
import cartaSobre from "../../assets/decoraciones/carta_sobre.svg";
import zeliAnteojos from "../../assets/personajes/zeli_anteojos.svg";
import { useI18n } from "../../i18n/index.jsx";
import LooseLetter from "./LooseLetter.jsx";

// Tarjeta de color de Contacto, como la de entrar y registrarse (AuthLayout): una frase grande arriba
// y Zeli con anteojos, grande, asomando abajo a la derecha mientras lee la carta, con cartitas que
// flotan alrededor. Medidas en unidades del contenedor (cqw/cqh) para que acompañe su tamaño.
export default function ContactPanel() {
  const { t } = useI18n();
  return (
    <aside
      aria-hidden="true"
      data-theme="light"
      className="tm-card hidden flex-col bg-sage p-[clamp(1.5rem,4dvh,2.75rem)] [container-type:size] [overflow:clip] lg:flex"
    >
      <p className="relative font-display text-[clamp(40px,min(14cqw,23cqh),128px)] leading-[0.92] font-black tracking-tighter whitespace-pre-line text-ink">
        {t("contact.headline")}
      </p>
      <LooseLetter
        src={cartaSobre}
        tilt="-rotate-12 tm-float-soft-a"
        hover="hover:-translate-y-2 hover:-rotate-6"
        className="top-[8%] right-[9%] w-[15cqw]"
      />
      <LooseLetter
        src={cartaAbierta}
        tilt="rotate-6 tm-float-soft-b"
        className="top-[34%] right-[38%] w-[12cqw]"
      />
      <LooseLetter
        src={cartaAzul}
        tilt="rotate-9 tm-float-soft-a"
        hover="hover:-translate-y-1.5 hover:rotate-8"
        className="top-[30%] right-[6%] w-[11cqw]"
      />
      {/* Zeli espejado, para que mire hacia abajo a la izquierda, donde está la carta. */}
      <div className="pointer-events-none absolute -right-[6%] -bottom-[18%] w-[min(62%,82cqh)] -scale-x-100">
        <img src={zeliAnteojos} alt="" className="w-full rotate-6" />
      </div>
      <LooseLetter
        src={carta}
        tilt="-rotate-8 tm-float-soft-b"
        hover="hover:-translate-y-2 hover:-rotate-4"
        className="bottom-[3%] left-[24%] w-[24cqw]"
      />
    </aside>
  );
}
