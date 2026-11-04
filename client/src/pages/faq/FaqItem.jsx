import { useState } from "react";

// Una pregunta que se despliega: el botón muestra la pregunta y un "+" que gira y se vuelve "×" al
// abrirla; la respuesta, a todo el ancho de la tarjeta, se abre y se cierra con suavidad (tm-reveal)
// y baja un poquito al aparecer. Cerrada, queda fuera del foco
// y de los lectores de pantalla (inert).
export default function FaqItem({ id, question, answer }) {
  const [open, setOpen] = useState(false);
  const buttonId = `faq-${id}`;
  const panelId = `faq-${id}-answer`;
  return (
    <li className="border-b border-border last:border-b-0">
      <h3>
        <button
          id={buttonId}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((current) => !current)}
          className="group flex min-h-16 w-full items-center justify-between gap-4 py-4 text-left font-display text-xl leading-tight font-extrabold"
        >
          {question}
          <span
            aria-hidden="true"
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition duration-300 ease-smooth ${
              open ? "rotate-45 bg-mustard text-ink" : "bg-surface group-hover:bg-mustard/40"
            }`}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.6"
              strokeLinecap="round"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
          </span>
        </button>
      </h3>
      <section
        id={panelId}
        aria-labelledby={buttonId}
        data-open={open || undefined}
        inert={!open}
        className="tm-reveal"
      >
        <div className="min-h-0 overflow-hidden">
          <p
            className={`pb-6 leading-relaxed text-text-muted transition-[translate] duration-300 ease-smooth ${
              open ? "translate-y-0" : "-translate-y-2"
            }`}
          >
            {answer}
          </p>
        </div>
      </section>
    </li>
  );
}
