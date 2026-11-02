import { useI18n } from "../../i18n/index.jsx";
import useHolaWave from "./useHolaWave.js";

// "Hola" en muchos idiomas: se escriben en su propio idioma, sin traducir. Cada uno tiene su forma
// orgánica, su color pastel, su tamaño y su giro propio (`tilt`, en grados).
const HOLAS = [
  {
    text: "Hola",
    tilt: -3,
    className:
      "rounded-[58%_42%_55%_45%/52%_60%_40%_48%] bg-mustard px-[55px] py-[21px] text-[68px]",
  },
  {
    text: "Hello",
    tilt: 4,
    className: "rounded-[45%_55%_40%_60%/60%_45%_55%_40%] bg-lilac px-[35px] py-[13px] text-[44px]",
  },
  {
    text: "Bonjour",
    tilt: -2,
    className: "rounded-[60%_40%_50%_50%/45%_55%_45%_55%] bg-sky px-[47px] py-[18px] text-[59px]",
  },
  {
    text: "你好",
    lang: "zh",
    tilt: 3,
    className:
      "rounded-[50%_50%_60%_40%/55%_45%_55%_45%] bg-terracotta px-[62px] py-[26px] font-['Noto_Sans_SC'] text-[61px] tracking-[0.02em]",
  },
  {
    text: "Ciao",
    tilt: 5,
    className: "rounded-[42%_58%_48%_52%/58%_42%_58%_42%] bg-sage px-[31px] py-[12px] text-[39px]",
  },
  {
    text: "Olá",
    tilt: -4,
    className:
      "rounded-[58%_42%_55%_45%/52%_60%_40%_48%] bg-orange px-[60px] py-[23px] text-[73px]",
  },
  {
    text: "Hallo",
    tilt: 3,
    className:
      "rounded-[45%_55%_40%_60%/60%_45%_55%_40%] bg-terracotta px-[35px] py-[13px] text-[43px]",
  },
  {
    text: "안녕",
    lang: "ko",
    tilt: -3,
    className:
      "rounded-[60%_40%_50%_50%/45%_55%_45%_55%] bg-orange px-[60px] py-[26px] font-['Noto_Sans_KR'] text-[48px] font-extrabold tracking-[0.02em]",
  },
  {
    text: "Salut",
    tilt: 4,
    className:
      "rounded-[50%_50%_60%_40%/55%_45%_55%_45%] bg-mustard px-[32px] py-[13px] text-[40px]",
  },
  {
    text: "Hej",
    tilt: -5,
    className: "rounded-[42%_58%_48%_52%/58%_42%_58%_42%] bg-lilac px-[49px] py-[20px] text-[61px]",
  },
  {
    text: "こんにちは",
    lang: "ja",
    tilt: 3,
    className:
      "rounded-[58%_42%_55%_45%/52%_60%_40%_48%] bg-sky px-[62px] py-[24px] font-['Noto_Sans_JP'] text-[46px] font-extrabold tracking-[0.02em]",
  },
  {
    text: "Oi",
    tilt: -3,
    className: "rounded-[45%_55%_40%_60%/60%_45%_55%_40%] bg-sage px-[29px] py-[12px] text-[36px]",
  },
];

// Flotan con desfase (alternando las dos flotaciones sutiles de la app) y la ola de useHolaWave
// los mueve con el cursor o el toque.
export default function LandingGreetings() {
  const { t } = useI18n();
  const banner = useHolaWave();
  return (
    <section
      aria-label={t("landing.greetings")}
      className="mx-auto mt-16 max-w-330 px-5 py-6 sm:px-8 lg:mt-24"
    >
      <ul
        ref={banner}
        className="flex flex-wrap items-center justify-center gap-4 font-display leading-none font-black tracking-[-0.04em] text-ink"
      >
        {HOLAS.map((hola, i) => (
          <li
            key={hola.text}
            lang={hola.lang}
            data-tilt={hola.tilt}
            className={`inline-block tm-fit-tight tm-wave-item ${i % 2 ? "tm-float-soft-b" : "tm-float-soft-a"} ${hola.className}`}
            style={{ rotate: `${hola.tilt}deg`, animationDelay: `${-i * 0.35}s` }}
          >
            {hola.text}
          </li>
        ))}
      </ul>
    </section>
  );
}
