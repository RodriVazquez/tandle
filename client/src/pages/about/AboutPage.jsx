import { Link } from "react-router";
import { CHARACTERS } from "../../components/characters.js";
import Logo from "../../components/Logo.jsx";
import { useI18n } from "../../i18n/index.jsx";

export const route = { path: "/sobre-nosotros", layout: "bare", guard: "public" };

// Integrantes del equipo. Para poner la foto de cada uno: guardarla en src/assets/equipo/,
// importarla arriba (p. ej. `import ana from "../../assets/equipo/ana.jpg"`) y ponerla en `photo`.
// Mientras `photo` sea null se muestra su personaje. Los textos (rol y descripción) están en
// es.json / en.json bajo "about.team.<id>.*".
const TEAM = [
  {
    id: "first",
    name: "Nombre Apellido",
    photo: null,
    character: "zeli",
    bg: "bg-sky",
    linkedin: "https://www.linkedin.com/in/usuario",
    github: "https://github.com/usuario",
  },
  {
    id: "second",
    name: "Nombre Apellido",
    photo: null,
    character: "vex",
    bg: "bg-lilac",
    linkedin: "https://www.linkedin.com/in/usuario",
    github: "https://github.com/usuario",
  },
  {
    id: "third",
    name: "Nombre Apellido",
    photo: null,
    character: "auri",
    bg: "bg-sage",
    linkedin: "https://www.linkedin.com/in/usuario",
    github: "https://github.com/usuario",
  },
];

function LinkedInIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect x="2" y="9" width="4" height="12" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22" />
    </svg>
  );
}

// Botón redondo de red social: tinta sobre la tarjeta pastel, con el mismo "sube al pasar el
// mouse" que el resto de los botones (tm-press).
function SocialLink({ href, label, children }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={label}
      className="tm-press flex h-11 w-11 items-center justify-center rounded-full bg-ink text-cream"
    >
      {children}
    </a>
  );
}

// Tarjeta pastel de cada integrante: foto (o su personaje), nombre, rol, descripción y redes.
// data-theme="light": se ve igual en modo oscuro, como las demás tarjetas pastel.
function MemberCard({ member }) {
  const { t } = useI18n();
  return (
    <article data-theme="light" className={`tm-card flex flex-col gap-4 p-6 ${member.bg}`}>
      <div className="flex items-center gap-4">
        <div className="relative h-22 w-22 shrink-0 overflow-hidden rounded-tile bg-cream">
          {member.photo ? (
            <img src={member.photo} alt="" className="h-full w-full object-cover" />
          ) : (
            <img
              src={CHARACTERS[member.character]}
              alt=""
              className="absolute -bottom-3 left-1/2 w-[115%] max-w-none -translate-x-1/2"
            />
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="font-display text-[26px] leading-none font-extrabold tracking-[-0.03em]">
            {member.name}
          </h3>
          <p className="font-semibold">{t(`about.team.${member.id}.role`)}</p>
        </div>
      </div>
      <p className="flex-1 leading-snug text-text-muted">{t(`about.team.${member.id}.bio`)}</p>
      <div className="flex gap-2.5">
        <SocialLink href={member.linkedin} label={t("about.linkedin", { name: member.name })}>
          <LinkedInIcon />
        </SocialLink>
        <SocialLink href={member.github} label={t("about.github", { name: member.name })}>
          <GitHubIcon />
        </SocialLink>
      </div>
    </article>
  );
}

// "Sobre nosotros": misión y equipo. Mismo lenguaje visual que la portada (logo arriba, título
// grande en Gabarito, tarjetas pastel con personajes flotando). La barra de navegación y el pie
// se agregan después, cuando se integre la rama que ya los tiene.
export default function AboutPage() {
  const { t } = useI18n();
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col gap-10 bg-bg px-6 pt-8.5 pb-12 text-text md:max-w-330 md:gap-16 md:px-8 md:pt-6 md:pb-20">
      <Link to="/" className="flex items-center gap-2.5 self-start font-display tm-title">
        <Logo />
        {t("app.name")}
      </Link>

      <header className="flex flex-col gap-5 md:gap-6">
        <h1 className="max-w-[7em] font-display text-display font-extrabold md:text-[clamp(72px,8vw,120px)]">
          {t("about.title")}
        </h1>
        <p className="max-w-105 text-lg leading-snug text-text-muted md:max-w-140 md:text-xl">
          {t("about.subtitle")}
        </p>
      </header>

      <section
        aria-labelledby="about-mission"
        data-theme="light"
        className="tm-card min-h-80 bg-mustard px-6 pt-7 pb-44 md:min-h-96 md:px-12 md:py-12 md:pr-[38%]"
      >
        <img
          src={CHARACTERS.ceri}
          alt=""
          className="pointer-events-none absolute -right-6 -bottom-16 w-56 -rotate-6 tm-float-soft-a md:-right-4 md:-bottom-24 md:w-[34%]"
        />
        <div className="relative flex flex-col items-start gap-5">
          <h2 id="about-mission" className="tm-chip border-ink">
            {t("about.mission.title")}
          </h2>
          <p className="font-display text-[32px] leading-[1.02] font-extrabold tracking-[-0.03em] md:text-[clamp(36px,4.2vw,56px)]">
            {t("about.mission.text")}
          </p>
        </div>
      </section>

      <section aria-labelledby="about-team" className="flex flex-col gap-6 md:gap-8">
        <div className="flex flex-col gap-3">
          <h2
            id="about-team"
            className="font-display text-hero font-extrabold md:text-[clamp(56px,5.5vw,80px)]"
          >
            {t("about.team.title")}
          </h2>
          <p className="max-w-140 text-lg leading-snug text-text-muted md:text-xl">
            {t("about.team.intro")}
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-3 md:gap-5">
          {TEAM.map((member) => (
            <MemberCard key={member.id} member={member} />
          ))}
        </div>
      </section>

      <section className="flex flex-col items-start gap-5 md:flex-row md:items-center md:justify-between">
        <p className="font-display text-section font-extrabold md:text-[clamp(28px,3vw,40px)]">
          {t("about.cta.text")}
        </p>
        <Link to="/contacto" className="tm-btn min-h-15 w-full bg-mustard text-lg text-ink md:w-auto md:px-8">
          {t("about.cta.button")}
        </Link>
      </section>
    </main>
  );
}
