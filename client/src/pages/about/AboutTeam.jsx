import { useI18n } from "../../i18n/index.jsx";
import GradCharacter from "./GradCharacter.jsx";

function GitHubIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0 opacity-70" fill="currentColor">
      <path d="M12 .5a11.5 11.5 0 0 0-3.6 22.4c.6.1.8-.3.8-.6v-2c-3.2.7-3.9-1.5-3.9-1.5-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.7.2 2.9.1 3.2.8.8 1.2 1.8 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A11.5 11.5 0 0 0 12 .5Z" />
    </svg>
  );
}

// Integrantes del equipo: nombre, clave del rol, usuario de GitHub y la tarjeta (color, lugar y
// giro), como las tarjetas de repaso de la landing. Se enderezan y suben al pasar el mouse (tm-lift).
// `character`: el personaje de cada uno. Para sumar la foto de perfil (tarjetas de AboutPeople),
// agregar `photo` con la imagen importada de assets.
export const TEAM = [
  {
    id: "abril",
    name: "Abril Duarte Sosa",
    github: "abrilduarte",
    character: "auri",
    card: "top-4 left-0 -rotate-6 bg-raised text-text",
  },
  {
    id: "rodrigo",
    name: "Rodrigo Vazquez Barreiro",
    github: "RodriVazquez",
    character: "ceri",
    card: "top-44 left-24 rotate-4 bg-mustard text-ink sm:left-32",
  },
  {
    id: "eliana",
    name: "Eliana Cabrera Giannini",
    github: "eligianni",
    character: "eden",
    card: "top-84 left-4 -rotate-3 bg-sky text-ink",
  },
];

// Las tres tarjetas del equipo con tres personajes de birrete: uno grande asomando arriba a la
// derecha, otro a la izquierda de la tarjeta del medio y otro flotando abajo a la derecha.
export default function AboutTeam() {
  const { t } = useI18n();
  return (
    // En notebooks (desde lg) va un poco más chico para que entre completo debajo de la barra; en
    // monitores grandes y altos vuelve a su tamaño.
    <div className="relative h-132 w-full max-w-140 min-w-0 tm-fit tm-scroll-in lg:flex-1 lg:[zoom:0.88] [@media(min-width:1536px)_and_(min-height:880px)]:[zoom:1]">
      <GradCharacter character="auri" className="top-6 right-0 w-36 rotate-10 sm:-right-4 sm:w-48" />
      <GradCharacter
        character="ceri"
        float="tm-float-soft-b"
        className="top-48 -left-16 hidden w-32 -rotate-10 sm:block lg:-left-24 lg:w-38"
      />
      <GradCharacter
        character="eden"
        float="tm-float-soft-b"
        className="right-2 -bottom-2 w-28 -rotate-8 sm:right-4 sm:w-40"
      />
      <ul aria-label={t("about.team.label")}>
        {TEAM.map(({ id, name, github, card }) => (
          <li
            key={id}
            className={`absolute flex h-44 w-80 flex-col items-center justify-center gap-2 rounded-card px-6 text-center shadow-card tm-lift ${card}`}
          >
            <span className="font-display text-title font-black">{name}</span>
            <span className="font-semibold opacity-75">{t(`about.team.${id}.role`)}</span>
            <a
              href={`https://github.com/${github}`}
              target="_blank"
              rel="noreferrer"
              aria-label={t("about.team.github", { name, user: github })}
              // El área para tocar crece por fuera (after:) sin ocupar lugar en la tarjeta.
              className="relative inline-flex items-center gap-1 text-sm font-semibold underline decoration-1 underline-offset-3 opacity-50 transition-opacity duration-200 after:absolute after:-inset-x-2 after:-inset-y-3 after:content-[''] hover:opacity-90"
            >
              <GitHubIcon />/{github}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
