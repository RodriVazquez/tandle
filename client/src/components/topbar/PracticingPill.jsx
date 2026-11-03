import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";

// "Practicas Español → Inglés": recuerda siempre desde qué idioma y hacia cuál practica la persona.
// Al entrar el cursor, la flecha da un solo empujón hacia la derecha. No se repite mientras el
// cursor sigue encima; vuelve a verse si sale y entra de nuevo (y si sale a mitad, lo termina).
export default function PracticingPill({ user }) {
  const { t, lang } = useI18n();
  const [nudging, setNudging] = useState(false);
  const catalog = useQuery({ queryKey: ["catalog"], queryFn: () => api.get("/api/catalog") });
  const name = (code) => {
    const item = catalog.data?.languages.find((l) => l.code === code);
    return lang === "en" ? item?.nameEn : item?.nameEs;
  };
  const from = name(user.nativeLanguage);
  const to = name(user.learningLanguage);
  if (!from || !to) {
    return null;
  }
  return (
    <p
      onMouseEnter={() => setNudging(true)}
      className="flex h-11 items-center gap-1.5 rounded-2xl border border-border bg-raised px-3.5 text-sm font-extrabold whitespace-nowrap"
    >
      <span className="sr-only">{t("topbar.practicingLabel", { from, to })}</span>
      <span aria-hidden="true" className="mr-0.5 font-semibold text-text-muted">
        {t("topbar.practicing")}
      </span>
      <span aria-hidden="true">{from}</span>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className={`h-4 w-4 ${nudging ? "animate-arrow-nudge" : ""}`}
        onAnimationEnd={() => setNudging(false)}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M5 12h14M13 6l6 6-6 6" />
      </svg>
      <span aria-hidden="true">{to}</span>
    </p>
  );
}
