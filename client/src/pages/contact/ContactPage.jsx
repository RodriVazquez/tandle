import SiteHeader from "../../components/SiteHeader.jsx";
import { useI18n } from "../../i18n/index.jsx";
import useScrollIn from "../landing/useScrollIn.js";
import ContactForm from "./ContactForm.jsx";
import ReadingZeli from "./ReadingZeli.jsx";

export const route = { path: "/contacto", layout: "bare", guard: "public" };

// Contacto, con el estilo de la landing (mismo contenedor y márgenes, bloques que aparecen al hacer
// scroll): dos tarjetas del mismo ancho, el título y el formulario en una blanca y Zeli leyendo con
// el buzón en una pastel. En celular la ilustración va primero.
export default function ContactPage() {
  const { t } = useI18n();
  const root = useScrollIn();
  return (
    <div ref={root} className="min-h-dvh overflow-x-clip bg-bg text-lg text-text">
      <SiteHeader active="contact" />
      <main className="mx-auto max-w-330 px-5 pt-6 pb-20 sm:px-8 lg:pt-10 lg:pb-28">
        <div className="grid gap-5 lg:grid-cols-2 lg:gap-6">
          <section
            aria-labelledby="contact-title"
            className="rounded-card bg-raised p-6 shadow-card tm-scroll-in sm:p-8 lg:p-10"
          >
            <header className="mb-7 flex flex-col gap-2">
              <h1 id="contact-title" className="font-display text-mid font-black">
                {t("contact.title")}
              </h1>
              <p className="text-lg leading-snug text-text-muted">{t("contact.subtitle")}</p>
            </header>
            <ContactForm />
            <p className="mt-6 text-base text-text-muted">
              {t("contact.orEmail")}{" "}
              <a
                href={`mailto:${t("contact.emailAddress")}`}
                className="font-bold text-text underline underline-offset-4 transition-opacity duration-200 hover:opacity-70"
              >
                {t("contact.emailAddress")}
              </a>
            </p>
          </section>

          {/* data-theme="light": la tarjeta pastel se ve igual en modo oscuro. */}
          <div
            data-theme="light"
            className="tm-card order-first flex min-h-80 items-center justify-center bg-sage px-6 pt-14 pb-8 tm-scroll-in lg:order-none lg:min-h-0 lg:pt-16"
          >
            <ReadingZeli mailbox className="w-[min(480px,70%)] -translate-x-[16%]" />
          </div>
        </div>
      </main>
    </div>
  );
}
