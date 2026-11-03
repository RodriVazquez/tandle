import { useState } from "react";
import { useI18n } from "../i18n/index.jsx";

const EYE = [
  "M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z",
  "M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
];
const EYE_OFF = [
  "M10.6 5.6A9.8 9.8 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-2.6 3.4M6.6 6.6C3.9 8.3 2.5 12 2.5 12s3.5 6.5 9.5 6.5a9.6 9.6 0 0 0 5.4-1.6",
  "M9.9 9.9a3 3 0 0 0 4.2 4.2",
  "M3 3l18 18",
];

// Campo de contraseña con un botón (ojo) para ver u ocultar lo que se escribe. El ojo muestra el
// estado: abierto = se ve lo escrito; tachado = oculto. Al pasar el mouse sólo se oscurece el
// ícono (sin círculo de fondo, que no entraba en el alto del campo).
// Recibe las mismas props que un <input>; `type` lo maneja el propio componente.
export default function PasswordInput({ className = "", type: _type, ...props }) {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input {...props} type={visible ? "text" : "password"} className={`${className} pr-14`} />
      <button
        type="button"
        aria-label={t("auth.reveal")}
        aria-pressed={visible}
        aria-controls={props.id}
        onClick={() => setVisible((value) => !value)}
        className="absolute top-1/2 right-1.5 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-text-muted transition-colors duration-200 ease-out hover:text-text"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-5.5 w-5.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {(visible ? EYE : EYE_OFF).map((d) => (
            <path key={d} d={d} />
          ))}
        </svg>
      </button>
    </div>
  );
}
