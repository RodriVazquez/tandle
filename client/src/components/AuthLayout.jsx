import { Link } from "react-router";
import { useI18n } from "../i18n/index.jsx";
import BackLink from "./BackLink.jsx";
import Logo from "./Logo.jsx";
import ThemeToggle from "./topbar/ThemeToggle.jsx";
import UiLanguageSelect from "./topbar/UiLanguageSelect.jsx";

// Pantallas de entrar y registrarse. Celular: la columna de siempre (flecha para volver, título y
// formulario). Escritorio (lg): barra con el logo, el idioma y el modo claro/oscuro; el formulario a
// la izquierda y, a la derecha, una tarjeta de color con una frase grande y un personaje.
// `characterPlace`: dónde asoma el personaje (cada uno tiene la cara y la forma distintas).
export default function AuthLayout({
  title,
  subtitle,
  headline,
  panel,
  character,
  characterPlace = "-right-[7%] -bottom-[16%]",
  children,
}) {
  const { t } = useI18n();
  return (
    <div className="min-h-dvh bg-bg text-text">
      <header className="hidden border-b border-border bg-raised lg:block">
        <div className="mx-auto flex h-18 w-full max-w-350 items-center justify-between px-8">
          <Link to="/" aria-label={t("topbar.home")} className="flex items-center gap-2.5">
            <Logo size="h-10 w-10" />
            <span
              aria-hidden="true"
              className="font-display text-2xl font-extrabold tracking-tight"
            >
              {t("app.name")}
            </span>
          </Link>
          <div className="flex items-center gap-2.5">
            <UiLanguageSelect local />
            <ThemeToggle local />
          </div>
        </div>
      </header>
      {/* Escritorio: la tarjeta de color mide lo mismo que el bloque del formulario (misma fila de
          la grilla) y los dos quedan centrados en la pantalla. */}
      <div className="mx-auto w-full max-w-350 lg:flex lg:min-h-[max(28rem,calc(100dvh-4.5rem-1px))] lg:items-center lg:px-8 lg:py-[clamp(1rem,4dvh,2rem)]">
        <div className="lg:grid lg:w-full lg:grid-cols-2 lg:items-stretch lg:gap-10">
          <main className="tm-auth mx-auto flex min-h-dvh w-full max-w-[480px] flex-col justify-center gap-5 px-4 py-6 lg:min-h-0 lg:max-w-[480px] lg:gap-[clamp(0.75rem,2.6dvh,1.5rem)] lg:px-0 lg:py-2">
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-1">
                <span className="lg:hidden">
                  <BackLink to="/" label={t("auth.back")} inline />
                </span>
                <h1 className="tm-title lg:text-[clamp(32px,min(4vw,7.5dvh),64px)] lg:leading-none lg:tracking-tight">
                  {title}
                </h1>
              </div>
              <p className="text-lg leading-snug text-text-muted lg:text-[clamp(15px,2.6dvh,20px)]">
                {subtitle}
              </p>
            </div>
            {children}
          </main>
          <aside
            aria-hidden="true"
            className={`tm-card hidden flex-col p-[clamp(1.5rem,4dvh,2.75rem)] [container-type:size] [overflow:clip] lg:flex ${panel}`}
          >
            <p className="relative font-display text-[clamp(40px,min(14cqw,23cqh),128px)] leading-[0.92] font-black tracking-tighter whitespace-pre-line text-ink">
              {headline}
            </p>
            <img
              src={character}
              alt=""
              className={`pointer-events-none absolute w-[min(66%,86cqh)] -rotate-6 ${characterPlace}`}
            />
          </aside>
        </div>
      </div>
    </div>
  );
}
