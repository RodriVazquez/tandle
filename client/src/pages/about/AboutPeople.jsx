import { useI18n } from "../../i18n/index.jsx";
import GradCharacter from "./GradCharacter.jsx";
import { GitHubIcon, TEAM } from "./team.jsx";

// Color del rol de cada uno.
const TILE = { abril: "bg-lilac", rodrigo: "bg-mustard", eliana: "bg-sky" };
// Fondo de la fotito cuando va el personaje: uno que contraste con su color (Auri es lila, por eso
// el de Abril va en verde y no en lila).
const PHOTO_BG = { abril: "bg-sage", rodrigo: "bg-mustard", eliana: "bg-sky" };

// Fotito de perfil con el marco de los avatares de la app (cuadrado redondeado). Mientras no haya
// foto (`photo` en TEAM), va el personaje con su birrete, que puede salirse del marco por arriba.
function TeamPhoto({ member }) {
  if (member.photo) {
    return (
      <img
        src={member.photo}
        alt=""
        className="h-20 w-20 shrink-0 rounded-2xl border border-pill-border object-cover"
      />
    );
  }
  return (
    <span
      data-theme="light"
      className={`relative h-20 w-20 shrink-0 rounded-2xl ${PHOTO_BG[member.id]}`}
    >
      <GradCharacter
        character={member.character}
        float=""
        className="bottom-[10%] left-1/2 w-[64%] -translate-x-1/2"
      />
    </span>
  );
}

// "Las personas detrás de Tandle": una introducción centrada y una tarjeta por integrante, con la
// fotito (su personaje con birrete), el nombre completo, el rol en una etiqueta de su color, qué
// hizo en el proyecto y el link a su GitHub. Al pasar el cursor, la tarjeta sube y crece un poco.
export default function AboutPeople() {
  const { t } = useI18n();
  return (
    <section
      aria-labelledby="about-people"
      className="mx-auto max-w-330 px-5 py-12 sm:px-8 lg:py-16"
    >
      <div className="mx-auto mb-12 flex max-w-200 flex-col items-center gap-4 text-center tm-scroll-in">
        <h2
          id="about-people"
          className="font-display text-mid font-black text-balance sm:text-hero"
        >
          {t("about.people.titleBefore")}
          <span className="text-hl-blue">{t("about.people.titleHighlight")}</span>
        </h2>
        <p className="text-xl leading-snug text-text-muted">{t("about.people.text")}</p>
      </div>
      <ul aria-label={t("about.team.label")} className="grid gap-5 md:grid-cols-3 lg:gap-6">
        {TEAM.map((member) => (
          // La animación de entrada va en el <li>; el hover, en la tarjeta de adentro (así no se pisan).
          <li key={member.id} className="tm-scroll-in">
            <article className="flex h-full flex-col gap-5 rounded-card bg-raised p-6 pt-8 shadow-card transition-[translate,scale,box-shadow] duration-400 ease-[cubic-bezier(.34,1.56,.64,1)] hover:-translate-y-1.5 hover:scale-[1.02] hover:shadow-[var(--tm-shadow-lift)] motion-reduce:hover:translate-y-0 motion-reduce:hover:scale-100 sm:p-7 sm:pt-9">
              <div className="flex items-center gap-4">
                <TeamPhoto member={member} />
                <div className="flex min-w-0 flex-col items-start gap-1.5">
                  <h3 className="font-display text-xl leading-tight font-extrabold tracking-tight text-balance">
                    {member.name}
                  </h3>
                  <p
                    data-theme="light"
                    className={`rounded-full px-3 py-1 text-sm font-bold text-ink ${TILE[member.id]}`}
                  >
                    {t(`about.team.${member.id}.role`)}
                  </p>
                </div>
              </div>
              <p className="text-base leading-relaxed text-text-muted">
                {t(`about.team.${member.id}.bio`)}
              </p>
              <a
                href={`https://github.com/${member.github}`}
                target="_blank"
                rel="noreferrer"
                aria-label={t("about.team.github", { name: member.name, user: member.github })}
                className="mt-auto inline-flex min-h-10 items-center gap-1.5 self-start text-sm font-bold text-text-muted underline decoration-1 underline-offset-3 transition-colors duration-200 hover:text-text"
              >
                <GitHubIcon />/{member.github}
              </a>
            </article>
          </li>
        ))}
      </ul>
    </section>
  );
}
