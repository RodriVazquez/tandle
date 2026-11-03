import { CHARACTERS } from "../../components/characters.js";
import { useI18n } from "../../i18n/index.jsx";

// Columna derecha de Amigos en escritorio, fuera de una sesión: adelanta que ahí van a aparecer
// las preguntas sugeridas durante la charla, con un personaje para que no quede vacía.
export default function SuggestionsPreview() {
  const { t } = useI18n();
  return (
    <section className="flex h-full flex-col gap-4 rounded-card bg-raised p-5 shadow-soft">
      <h2 className="font-display text-xl font-extrabold">{t("friends.suggestionsTitle")}</h2>
      <div className="flex h-48 items-center justify-center rounded-tile bg-sage">
        <img src={CHARACTERS.ceri} alt="" className="w-36 -rotate-6 tm-float-soft-a" />
      </div>
      <p className="text-text-muted">{t("friends.suggestionsBody")}</p>
    </section>
  );
}
