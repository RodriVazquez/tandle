import { Link } from "react-router";
import { useI18n } from "../i18n/index.jsx";

// Columnas de links del pie, con todas las páginas públicas.
const COLUMNS = [
  {
    key: "tandle",
    links: [
      { key: "home", to: "/" },
      { key: "about", to: "/sobre-nosotros" },
      { key: "plans", to: "/planes" },
    ],
  },
  {
    key: "account",
    links: [
      { key: "signup", to: "/registro" },
      { key: "login", to: "/entrar" },
      { key: "forgot", to: "/olvide" },
    ],
  },
  {
    key: "help",
    links: [
      { key: "faq", to: "/faq" },
      { key: "contact", to: "/contacto" },
    ],
  },
];

// Redes, como una columna más. TODO: completar con las cuentas reales de Tandle (hoy apuntan a la
// página de inicio de cada red).
const SOCIAL = [
  { name: "Instagram", href: "https://www.instagram.com/" },
  { name: "TikTok", href: "https://www.tiktok.com/" },
  { name: "LinkedIn", href: "https://www.linkedin.com/" },
  { name: "GitHub", href: "https://github.com/" },
];

const heading = "mb-3 font-display text-base font-extrabold";
const link =
  "inline-flex min-h-9 items-center text-sm font-bold text-text-muted transition-colors hover:text-text";

// Pie de las páginas públicas (como el de Duolingo): columnas repartidas de borde a borde (la última
// queda pegada al margen derecho, así no sobra espacio), con márgenes iguales a los dos lados, con todas las páginas y las redes; abajo, una línea legal
// chiquita y centrada. Va en un tono apenas más oscuro que el fondo.
export default function SiteFooter() {
  const { t } = useI18n();
  return (
    <footer className="border-t border-border bg-footer text-text">
      <div className="mx-auto w-full max-w-250 px-6 pt-12 pb-8 sm:px-10">
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 md:flex md:justify-between">
          {COLUMNS.map((column) => (
            <nav key={column.key} aria-labelledby={`footer-${column.key}`}>
              <h2 id={`footer-${column.key}`} className={heading}>
                {t(`footer.${column.key}.title`)}
              </h2>
              <ul className="flex flex-col">
                {column.links.map((item) => (
                  <li key={item.key}>
                    <Link to={item.to} className={link}>
                      {t(`footer.${column.key}.${item.key}`)}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
          <nav aria-labelledby="footer-social">
            <h2 id="footer-social" className={heading}>
              {t("footer.social")}
            </h2>
            <ul className="flex flex-col">
              {SOCIAL.map((item) => (
                <li key={item.name}>
                  <a href={item.href} target="_blank" rel="noreferrer" className={link}>
                    {item.name}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <p className="mt-10 border-t border-border pt-6 text-center text-xs leading-relaxed text-text-muted">
          {t("footer.legal", { year: new Date().getFullYear() })}
        </p>
      </div>
    </footer>
  );
}
