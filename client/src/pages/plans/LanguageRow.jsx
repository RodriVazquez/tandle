import { useI18n } from "../../i18n/index.jsx";
import useHolaWave from "../landing/useHolaWave.js";

// Idiomas, cada uno escrito en su propio idioma, con la forma orgánica y los colores de los "Hola"
// de la landing. Los de hoy (español e inglés) van llenos; los que vienen, más suaves.
const LANGUAGES = [
  { text: "Español", lang: "es", ready: true, tilt: -3, shape: "rounded-[58%_42%_55%_45%/52%_60%_40%_48%] bg-mustard px-8 py-3 text-[40px]" },
  { text: "English", lang: "en", ready: true, tilt: 3, shape: "rounded-[45%_55%_40%_60%/60%_45%_55%_40%] bg-sky px-8 py-3 text-[40px]" },
  { text: "Français", lang: "fr", tilt: -2, shape: "rounded-[60%_40%_50%_50%/45%_55%_45%_55%] bg-lilac px-5 py-2 text-[26px]" },
  { text: "Português", lang: "pt", tilt: 4, shape: "rounded-[50%_50%_60%_40%/55%_45%_55%_45%] bg-sage px-6 py-2.5 text-[30px]" },
  { text: "Italiano", lang: "it", tilt: -4, shape: "rounded-[42%_58%_48%_52%/58%_42%_58%_42%] bg-terracotta px-5 py-2 text-[24px]" },
  { text: "Deutsch", lang: "de", tilt: 3, shape: "rounded-[58%_42%_55%_45%/52%_60%_40%_48%] bg-orange px-5 py-2 text-[26px]" },
  { text: "日本語", lang: "ja", tilt: -3, shape: "rounded-[45%_55%_40%_60%/60%_45%_55%_40%] bg-sky px-5 py-2.5 font-['Noto_Sans_JP'] text-[26px] font-extrabold" },
  { text: "한국어", lang: "ko", tilt: 5, shape: "rounded-[60%_40%_50%_50%/45%_55%_45%_55%] bg-mustard px-6 py-2.5 font-['Noto_Sans_KR'] text-[28px] font-extrabold" },
];

// Fila irregular de idiomas: flotan con desfase y se mueven con el cursor (la misma ola que los
// saludos de la landing). Arriba, una línea que aclara cuáles ya están.
export default function LanguageRow() {
  const { t } = useI18n();
  const row = useHolaWave();
  return (
    <section aria-labelledby="plans-languages" className="mx-auto max-w-330 px-5 py-10 sm:px-8 lg:py-14">
      <h2 id="plans-languages" className="mb-8 text-center text-xl text-text-muted tm-scroll-in">
        {t("plans.languages.title")}
      </h2>
      <ul
        ref={row}
        className="flex flex-wrap items-center justify-center gap-3 font-display lg:flex-nowrap leading-none font-black tracking-[-0.04em] text-ink sm:gap-4"
      >
        {LANGUAGES.map((language, i) => (
          <li
            key={language.text}
            lang={language.lang}
            data-tilt={language.tilt}
            className={`relative inline-block tm-fit-tight tm-wave-item ${i % 2 ? "tm-float-soft-b" : "tm-float-soft-a"} ${language.shape} ${language.ready ? "" : "opacity-55"}`}
            style={{ rotate: `${language.tilt}deg`, animationDelay: `${-i * 0.35}s` }}
          >
            {language.text}
            {!language.ready && <span className="sr-only"> ({t("plans.languages.soon")})</span>}
          </li>
        ))}
      </ul>
      <p className="mt-6 text-center text-sm font-bold tracking-wide text-text-muted uppercase">
        {t("plans.languages.soonNote")}
      </p>
    </section>
  );
}
