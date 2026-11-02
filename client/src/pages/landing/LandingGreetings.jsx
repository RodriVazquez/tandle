import { useI18n } from "../../i18n/index.jsx";
import useHolaWave from "./useHolaWave.js";

// "Hola" en muchos idiomas: se escriben en su propio idioma, sin traducir. Cada uno flota con
// desfase y la ola de useHolaWave los mueve con el cursor o el toque.
const HOLAS = [
  [
    "Hola",
    null,
    "[transform:rotate(-3deg)] rounded-[58%_42%_55%_45%/52%_60%_40%_48%] bg-miel px-[55px] py-[21px] text-[68px]",
  ],
  [
    "Hello",
    null,
    "[transform:rotate(4deg)] rounded-[45%_55%_40%_60%/60%_45%_55%_40%] bg-lila px-[35px] py-[13px] text-[44px]",
  ],
  [
    "Bonjour",
    null,
    "[transform:rotate(-2deg)] rounded-[60%_40%_50%_50%/45%_55%_45%_55%] bg-celeste px-[47px] py-[18px] text-[59px]",
  ],
  [
    "你好",
    "zh",
    "[transform:rotate(3deg)] rounded-[50%_50%_60%_40%/55%_45%_55%_45%] bg-terracota px-[62px] py-[26px] font-['Noto_Sans_SC'] text-[61px] tracking-[0.02em]",
  ],
  [
    "Ciao",
    null,
    "[transform:rotate(5deg)] rounded-[42%_58%_48%_52%/58%_42%_58%_42%] bg-salvia px-[31px] py-[12px] text-[39px]",
  ],
  [
    "Olá",
    null,
    "[transform:rotate(-4deg)] rounded-[58%_42%_55%_45%/52%_60%_40%_48%] bg-naranja px-[60px] py-[23px] text-[73px]",
  ],
  [
    "Hallo",
    null,
    "[transform:rotate(3deg)] rounded-[45%_55%_40%_60%/60%_45%_55%_40%] bg-terracota px-[35px] py-[13px] text-[43px]",
  ],
  [
    "안녕",
    "ko",
    "[transform:rotate(-3deg)] rounded-[60%_40%_50%_50%/45%_55%_45%_55%] bg-naranja px-[60px] py-[26px] font-['Noto_Sans_KR'] text-[48px] font-extrabold tracking-[0.02em]",
  ],
  [
    "Salut",
    null,
    "[transform:rotate(4deg)] rounded-[50%_50%_60%_40%/55%_45%_55%_45%] bg-miel px-[32px] py-[13px] text-[40px]",
  ],
  [
    "Hej",
    null,
    "[transform:rotate(-5deg)] rounded-[42%_58%_48%_52%/58%_42%_58%_42%] bg-lila px-[49px] py-[20px] text-[61px]",
  ],
  [
    "こんにちは",
    "ja",
    "[transform:rotate(3deg)] rounded-[58%_42%_55%_45%/52%_60%_40%_48%] bg-celeste px-[62px] py-[24px] font-['Noto_Sans_JP'] text-[46px] font-extrabold tracking-[0.02em]",
  ],
  [
    "Oi",
    null,
    "[transform:rotate(-3deg)] rounded-[45%_55%_40%_60%/60%_45%_55%_40%] bg-salvia px-[29px] py-[12px] text-[36px]",
  ],
];

export default function LandingGreetings() {
  const { t } = useI18n();
  const banner = useHolaWave();
  return (
    <section
      aria-label={t("landing.greetings")}
      className="mx-auto mt-16 max-w-[1320px] px-5 py-6 sm:px-8 lg:mt-24"
    >
      <ul
        ref={banner}
        className="lp-hola flex flex-wrap items-center justify-center gap-4 font-display font-black leading-none tracking-[-0.04em]"
      >
        {HOLAS.map(([text, lang, className], i) => (
          <li
            key={text}
            lang={lang ?? undefined}
            className={`lp-float inline-block ${className}`}
            style={{ animationDelay: `${i * 0.35}s`, animationDuration: `${5 + (i % 4)}s` }}
          >
            {text}
          </li>
        ))}
      </ul>
    </section>
  );
}
