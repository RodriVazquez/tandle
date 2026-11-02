import { CHARACTERS } from "../../components/characters.js";
import { useI18n } from "../../i18n/index.jsx";

// Tres amigos de muestra, con el estado de presencia como en la lista de Amigos (color + texto).
const FRIENDS = [
  {
    name: "Lucía",
    dir: "esEn",
    online: true,
    tile: "bg-terracotta",
    char: "vex",
    place: "top-2.5 left-0 -rotate-2 sm:left-5",
  },
  {
    name: "Tom",
    dir: "enEs",
    online: true,
    tile: "bg-orange",
    char: "auri",
    place: "top-45 left-[8%] rotate-2 sm:left-37.5",
  },
  {
    name: "Sam",
    dir: "enEs",
    online: false,
    tile: "bg-lilac",
    char: "eden",
    place: "top-87.5 left-0 -rotate-[1.5deg] sm:left-10",
  },
];

// "Haz amigos de verdad": las tarjetas se levantan y se enderezan al pasar el mouse.
export default function LandingFriends() {
  const { t } = useI18n();
  return (
    <section className="mx-auto flex max-w-330 flex-col items-center gap-12 px-5 py-12 sm:px-8 lg:flex-row">
      <div className="relative h-125 w-full max-w-150 min-w-0 tm-fit tm-scroll-in lg:flex-1">
        {FRIENDS.map((f) => (
          <div
            key={f.name}
            className={`absolute flex w-[min(460px,92%)] items-center gap-4.5 rounded-card bg-raised py-4.5 pr-6 pl-4.5 shadow-card tm-lift ${f.place}`}
          >
            <div
              className={`flex h-22 w-22 flex-none items-center justify-center rounded-tile ${f.tile}`}
            >
              <img src={CHARACTERS[f.char]} alt="" className="h-auto w-16.5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-display text-name font-black">{f.name}</p>
              <p className="mt-1 text-lg text-text-muted">{t(`landing.friends.${f.dir}`)}</p>
              <p className="mt-1.5 flex items-center gap-2 text-sm font-bold text-text-muted">
                <span
                  aria-hidden="true"
                  className={`h-2.5 w-2.5 rounded-full ${f.online ? "bg-status-available" : "bg-status-offline"}`}
                />
                {t(f.online ? "landing.friends.online" : "landing.friends.offline")}
              </p>
            </div>
            {f.online && (
              <span className="rounded-chip bg-primary px-4.5 py-2.5 text-sm font-extrabold text-on-primary">
                {t("landing.friends.invite")}
              </span>
            )}
          </div>
        ))}
      </div>
      <div className="flex min-w-0 flex-col gap-5 tm-scroll-in lg:flex-1">
        <h2 className="font-display text-showcase font-black">
          {t("landing.friends.titleBefore")}
          <span className="text-hl-blue">{t("landing.friends.titleHighlight")}</span>
          {t("landing.friends.titleAfter")}
        </h2>
        <p className="max-w-135 text-2xl leading-snug text-text-muted">
          {t("landing.friends.text")}
        </p>
      </div>
    </section>
  );
}
