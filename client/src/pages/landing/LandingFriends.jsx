import { useI18n } from "../../i18n/index.jsx";
import { PERSONAJES } from "./landingAssets.js";

// Tres tarjetas de amigo de muestra. `unrotate` es el giro contrario al propio: al pasar el mouse
// la tarjeta se endereza.
const FRIENDS = [
  {
    name: "Lucía",
    dir: "esEn",
    online: true,
    tile: "bg-terracota",
    char: "vex",
    unrotate: "2deg",
    place: "left-0 top-2.5 [transform:rotate(-2deg)] sm:left-5",
  },
  {
    name: "Tom",
    dir: "enEs",
    online: true,
    tile: "bg-naranja",
    char: "auri",
    unrotate: "-2deg",
    place: "left-[8%] top-[180px] [transform:rotate(2deg)] sm:left-[150px]",
  },
  {
    name: "Sam",
    dir: "enEs",
    online: false,
    tile: "bg-ciruela",
    char: "eden",
    unrotate: "1.5deg",
    place: "left-0 top-[350px] [transform:rotate(-1.5deg)] sm:left-10",
  },
];

export default function LandingFriends() {
  const { t } = useI18n();
  return (
    <section className="mx-auto flex max-w-[1320px] flex-col items-center gap-12 px-5 py-12 sm:px-8 lg:flex-row">
      <div className="lp-reveal lp-fit relative h-[500px] w-full min-w-0 max-w-[600px] lg:flex-1">
        {FRIENDS.map((f) => (
          <div
            key={f.name}
            style={{ "--unrotate": f.unrotate }}
            className={`lp-friend-card absolute flex w-[min(460px,92%)] items-center gap-[18px] rounded-[30px] bg-white py-[18px] pl-[18px] pr-6 shadow-landing-card ${f.place}`}
          >
            <div
              className={`flex h-[88px] w-[88px] flex-none items-center justify-center rounded-[26px] ${f.tile}`}
            >
              <img
                src={PERSONAJES[f.char]}
                alt={f.char[0].toUpperCase() + f.char.slice(1)}
                className="h-auto w-[66px]"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-display text-[32px] font-black leading-none tracking-[-0.03em]">
                {f.name}
              </div>
              <div className="mt-1 text-[17px] text-suave">{t(`landing.friends.${f.dir}`)}</div>
              <div className="mt-1.5 flex items-center gap-2 text-sm font-bold text-suave">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${f.online ? "bg-musgo" : "bg-[#B9AFA6]"}`}
                />
                {t(f.online ? "landing.friends.online" : "landing.friends.offline")}
              </div>
            </div>
            {f.online && (
              <span className="rounded-xl bg-tinta px-[18px] py-2.5 text-[15px] font-extrabold text-[#FFF7EE]">
                {t("landing.friends.invite")}
              </span>
            )}
          </div>
        ))}
      </div>
      <div className="lp-reveal flex min-w-0 lg:flex-1 flex-col gap-5">
        <h2 className="font-display text-[clamp(48px,6vw,92px)] font-black leading-[0.95] tracking-[-0.04em]">
          {t("landing.friends.titleBefore")}
          <span className="text-azul">{t("landing.friends.titleHighlight")}</span>
          {t("landing.friends.titleAfter")}
        </h2>
        <p className="max-w-[540px] text-2xl leading-snug text-suave">
          {t("landing.friends.text")}
        </p>
      </div>
    </section>
  );
}
