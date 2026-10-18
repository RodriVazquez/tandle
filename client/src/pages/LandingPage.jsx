import { Link } from "react-router";
import { useI18n } from "../i18n/index.jsx";

export const route = { path: "/", layout: "bare", guard: "public" };

const pill =
  "inline-flex min-h-11 items-center justify-center rounded-full px-6 font-semibold transition-opacity duration-150 ease-out active:opacity-80";

export default function LandingPage() {
  const { t } = useI18n();
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col justify-center gap-6 px-4">
      <p className="text-sm font-semibold text-primary">{t("app.name")}</p>
      <h1 className="text-2xl font-bold">{t("landing.title")}</h1>
      <p className="text-text-muted">{t("landing.subtitle")}</p>
      <div className="flex flex-col gap-3">
        <Link to="/registro" className={`${pill} bg-primary-strong text-on-primary`}>
          {t("landing.register")}
        </Link>
        <Link to="/entrar" className={`${pill} border border-border text-text`}>
          {t("landing.login")}
        </Link>
      </div>
    </main>
  );
}
