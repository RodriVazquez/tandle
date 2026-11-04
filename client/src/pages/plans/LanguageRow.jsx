import { useI18n } from "../../i18n/index.jsx";
import useHolaWave from "../landing/useHolaWave.js";

// Idiomas, cada uno escrito en su propio idioma, con la misma distribución que los "Hola" de la
// landing: mismo orden, forma, color y giro. Las letras van más chicas (los nombres son más largos
// que los saludos) para que cada globo quede del tamaño de los de la landing. Los de hoy (español e inglés) van llenos; los
// que vienen, más suaves.
const LANGUAGES = [
  {
    text: "Español",
    lang: "es",
    ready: true,
    tilt: -3,
    className:
      "rounded-[58%_42%_55%_45%/52%_60%_40%_48%] bg-mustard px-[36px] py-[14px] text-[44px]",
  },
  {
    text: "English",
    lang: "en",
    ready: true,
    tilt: 4,
    className: "rounded-[45%_55%_40%_60%/60%_45%_55%_40%] bg-lilac px-[23px] py-[8px] text-[29px]",
  },
  {
    text: "Français",
    lang: "fr",
    tilt: -2,
    className: "rounded-[60%_40%_50%_50%/45%_55%_45%_55%] bg-sky px-[31px] py-[12px] text-[38px]",
  },
  {
    text: "中文",
    lang: "zh",
    tilt: 3,
    className:
      "rounded-[50%_50%_60%_40%/55%_45%_55%_45%] bg-terracotta px-[40px] py-[17px] font-['Noto_Sans_SC'] text-[40px] tracking-[0.02em]",
  },
  {
    text: "Italiano",
    lang: "it",
    tilt: 5,
    className: "rounded-[42%_58%_48%_52%/58%_42%_58%_42%] bg-sage px-[20px] py-[8px] text-[25px]",
  },
  {
    text: "Português",
    lang: "pt",
    tilt: -4,
    className:
      "rounded-[58%_42%_55%_45%/52%_60%_40%_48%] bg-orange px-[39px] py-[15px] text-[47px]",
  },
  {
    text: "Deutsch",
    lang: "de",
    tilt: 3,
    className:
      "rounded-[45%_55%_40%_60%/60%_45%_55%_40%] bg-terracotta px-[23px] py-[8px] text-[28px]",
  },
  {
    text: "한국어",
    lang: "ko",
    tilt: -3,
    className:
      "rounded-[60%_40%_50%_50%/45%_55%_45%_55%] bg-orange px-[39px] py-[17px] font-['Noto_Sans_KR'] text-[31px] font-extrabold tracking-[0.02em]",
  },
  {
    text: "Svenska",
    lang: "sv",
    tilt: -5,
    className: "rounded-[42%_58%_48%_52%/58%_42%_58%_42%] bg-lilac px-[32px] py-[13px] text-[40px]",
  },
  {
    text: "日本語",
    lang: "ja",
    tilt: 3,
    className:
      "rounded-[58%_42%_55%_45%/52%_60%_40%_48%] bg-sky px-[40px] py-[16px] font-['Noto_Sans_JP'] text-[30px] font-extrabold tracking-[0.02em]",
  },
];

// Flotan con desfase y se mueven con el cursor (la misma ola que los saludos de la landing).
// Arriba, una línea que aclara cuáles ya están.
export default function LanguageRow() {
  const { t } = useI18n();
  const row = useHolaWave();
  return (
    <section
      aria-labelledby="plans-languages"
      className="mx-auto max-w-330 px-5 py-10 sm:px-8 lg:py-14"
    >
      <h2 id="plans-languages" className="mb-8 text-center text-xl text-text-muted tm-scroll-in">
        {t("plans.languages.title")}
      </h2>
      <ul
        ref={row}
        className="flex flex-wrap items-center justify-center gap-4 font-display leading-none font-black tracking-[-0.04em] text-ink"
      >
        {LANGUAGES.map((language, i) => (
          <li
            key={language.text}
            lang={language.lang}
            data-tilt={language.tilt}
            className={`inline-block tm-fit-tight tm-wave-item ${i % 2 ? "tm-float-soft-b" : "tm-float-soft-a"} ${language.className} ${language.ready ? "" : "opacity-50"}`}
            style={{ rotate: `${language.tilt}deg`, animationDelay: `${-i * 0.35}s` }}
          >
            {language.text}
            {!language.ready && <span className="sr-only"> ({t("plans.languages.soon")})</span>}
          </li>
        ))}
      </ul>
      <p className="mt-8 text-center text-sm font-bold tracking-wide text-text-muted uppercase">
        {t("plans.languages.soonNote")}
      </p>
    </section>
  );
}
