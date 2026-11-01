import { CHARACTERS } from "../../components/characters.js";
import { useI18n } from "../../i18n/index.jsx";

// Centro de Amigos en tablet y escritorio cuando ya hay amigos pero ninguna sesión abierta:
// Auri (lila) sobre naranja suave (el mostaza ya es de Tarjetas) y qué hacer (invitar a alguien
// disponible desde la lista).
export default function FriendsPickCard() {
  const { t } = useI18n();
  return (
    <div className="tm-card flex h-[clamp(18rem,calc(100dvh-16rem),34rem)] flex-col bg-orange p-10">
      <img
        src={CHARACTERS.auri}
        alt=""
        className="pointer-events-none absolute -right-[calc(6%+10px)] -bottom-[calc(4%+18px)] w-[42%] max-w-80 rotate-6 tm-float-a"
      />
      <h2 className="relative max-w-120 font-display text-hero leading-[1.02] font-extrabold">
        {t("friends.pickTitle")}
      </h2>
      <p className="relative mt-3 max-w-90 text-lg font-semibold">{t("friends.pickBody")}</p>
    </div>
  );
}
