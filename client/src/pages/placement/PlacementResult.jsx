import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { CHARACTERS } from "../../components/characters.js";
import { useI18n } from "../../i18n/index.jsx";

const LEVELS = ["beginner", "intermediate", "advanced"];

// Resultado del test: una tarjeta con el personaje, "Tu nivel de {idioma}", el nivel en grande, la
// barra de tres pasos (con el nivel alcanzado resaltado) y cuántas respuestas acertó; debajo,
// "Continuar" lleva a Descubrir.
export default function PlacementResult({ result, languageName, total }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const reached = LEVELS.indexOf(result.level);

  async function goOn() {
    await queryClient.invalidateQueries({ queryKey: ["me"] });
    navigate("/descubrir", { replace: true });
  }

  return (
    <div className="flex animate-page-in flex-col gap-5">
      <h1 className="tm-title">{t("placement.resultTitle")}</h1>
      <section className="flex flex-col gap-4 rounded-card bg-raised p-5 shadow-soft">
        <div className="flex h-44 items-center justify-center rounded-tile bg-lilac">
          <img src={CHARACTERS.ceri} alt="" className="h-36 animate-pop-in tm-float-soft-a" />
        </div>
        <div className="flex flex-col gap-1">
          <p className="text-sm font-bold text-text-muted">
            {t("placement.yourLevel", { language: languageName })}
          </p>
          <p
            data-testid="placement-level"
            className="font-display text-[clamp(44px,12vw,60px)] leading-none font-extrabold tracking-tight"
          >
            {t(`level.${result.level}`)}
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <span aria-hidden="true" className="grid grid-cols-3 gap-1.5">
            {LEVELS.map((level, index) => (
              <span
                key={level}
                className={`h-2 rounded-full ${index <= reached ? "bg-orange" : "bg-border"}`}
              />
            ))}
          </span>
          <span aria-hidden="true" className="grid grid-cols-3 text-center text-sm">
            {LEVELS.map((level, index) => (
              <span
                key={level}
                className={index === reached ? "font-extrabold" : "font-semibold text-text-muted"}
              >
                {t(`level.${level}`)}
              </span>
            ))}
          </span>
        </div>
        <p className="font-semibold text-text-muted">
          {t("placement.score", { score: result.score, total })}
        </p>
      </section>
      <button type="button" onClick={goOn} className="tm-btn bg-primary-strong text-on-primary">
        {t("placement.continue")}
      </button>
    </div>
  );
}
