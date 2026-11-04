import SiteFooter from "../../components/SiteFooter.jsx";
import SiteHeader from "../../components/SiteHeader.jsx";
import { useI18n } from "../../i18n/index.jsx";
import ContactForm from "./ContactForm.jsx";
import ContactPanel from "./ContactPanel.jsx";

export const route = { path: "/contacto", layout: "bare", guard: "public" };

// Contacto, con la misma disposición que entrar y registrarse (AuthLayout): la barra pública arriba,
// el título y el formulario a la izquierda y, en escritorio, la tarjeta de color con Ceri y las
// cartitas a la derecha, del mismo alto que el formulario (hasta el botón). En celular, sólo el formulario.
export default function ContactPage() {
  const { t } = useI18n();
  return (
    <div className="min-h-dvh bg-bg text-text">
      <SiteHeader />
      <div className="mx-auto w-full max-w-350 lg:flex lg:min-h-[max(28rem,calc(100dvh-4.5rem-1px))] lg:items-center lg:px-8 lg:py-[clamp(1rem,4dvh,2rem)]">
        <div className="lg:grid lg:w-full lg:grid-cols-2 lg:items-stretch lg:gap-x-10 lg:gap-y-4">
          <main className="tm-auth mx-auto flex w-full max-w-[480px] flex-col justify-center gap-5 px-4 pt-8 pb-5 lg:max-w-[480px] lg:gap-[clamp(0.75rem,2dvh,1.25rem)] lg:px-0 lg:py-0">
            <div className="flex flex-col gap-2">
              <h1 className="tm-title lg:text-[clamp(32px,min(4vw,7.5dvh),64px)] lg:leading-none lg:tracking-tight">
                {t("contact.title")}
              </h1>
              <p className="text-lg leading-snug text-text-muted lg:text-[clamp(15px,2.6dvh,20px)]">
                {t("contact.subtitle")}
              </p>
            </div>
            <ContactForm />
          </main>
          <ContactPanel />
          {/* Fuera de la fila del formulario: así la tarjeta de color termina donde termina el botón. */}
          <p className="mx-auto w-full max-w-[480px] px-4 pb-8 text-center text-base text-text-muted lg:col-start-1 lg:px-0 lg:pb-0">
              {t("contact.orEmail")}{" "}
              <a
                href={`mailto:${t("contact.emailAddress")}`}
                className="font-bold text-text underline underline-offset-4 transition-opacity duration-200 hover:opacity-70"
              >
                {t("contact.emailAddress")}
              </a>
          </p>
        </div>
      </div>
      <SiteFooter />
    </div>
  );
}
