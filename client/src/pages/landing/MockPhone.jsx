import TabIcon, { TABS } from "../../components/NavTabs.jsx";
import { useI18n } from "../../i18n/index.jsx";

// Teléfono de los mockups de la landing: marco oscuro y, adentro, una pantalla del tamaño de un
// celular (390 × 760) achicada con `zoom` para que entre en el marco. Las pantallas están armadas
// con los mismos tokens que la app, así que siguen solas el tema claro u oscuro de la página. Para
// los lectores de pantalla es una imagen (`label`) y nada de adentro recibe foco (`inert`).
export default function MockPhone({ label, className = "", children }) {
  return (
    <div
      role="img"
      aria-label={label}
      className={`absolute w-55 overflow-hidden rounded-phone border-7 border-ink bg-ink shadow-modal sm:w-75 ${className}`}
    >
      <div inert className="relative h-190 w-97.5 overflow-hidden [zoom:0.528] sm:[zoom:0.733]">
        {children}
      </div>
    </div>
  );
}

// Barra inferior de la app en celular (AppShell), con `active` marcada.
export function MockTabBar({ active }) {
  const { t } = useI18n();
  return (
    <div className="absolute inset-x-0 bottom-0 border-t border-border bg-raised pb-3.5">
      <ul className="flex px-5">
        {TABS.map((tab) => {
          const isActive = tab.to === active;
          return (
            <li
              key={tab.to}
              className={`relative flex min-h-14 flex-1 flex-col items-center gap-0.5 pt-3.5 text-xs ${
                isActive ? "font-extrabold text-text" : "font-semibold text-text-muted"
              }`}
            >
              {isActive && (
                <span className="absolute -top-0.5 h-1 w-7.5 rounded-b-sm bg-nav-active" />
              )}
              <TabIcon name={tab.icon} />
              <span>{t(tab.key)}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
