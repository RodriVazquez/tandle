import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useI18n } from "../../i18n/index.jsx";

const GAP = 8;
const CHIP = "tm-tag short:py-1";
// El nivel usa el mismo chip que los intereses (mismo alto, borde y radio), sólo relleno oscuro.
const STRONG = "tm-tag border-primary-strong bg-primary-strong text-on-primary short:py-1";

function Chip({ item }) {
  return <span className={item.strong ? STRONG : CHIP}>{item.label}</span>;
}

// Cuántos chips entran enteros en el alto disponible, dejando lugar para el chip "+N" si hace falta.
// Mide una copia invisible con todos los chips en el mismo ancho.
function fittingCount(measure, height) {
  const chips = [...measure.querySelectorAll("[data-chip]")];
  const plus = measure.querySelector("[data-plus]");
  if (chips.length === 0) {
    return 0;
  }
  const bottom = (el) => el.offsetTop + el.offsetHeight;
  if (bottom(chips[chips.length - 1]) <= height) {
    return chips.length;
  }
  const width = measure.clientWidth;
  for (let count = chips.length - 1; count >= 0; count -= 1) {
    const last = chips[count - 1];
    if (last && bottom(last) > height) {
      continue;
    }
    // El "+N" va a la derecha del último chip, o en la fila siguiente si no entra.
    const sameRow = last && last.offsetLeft + last.offsetWidth + GAP + plus.offsetWidth <= width;
    const plusBottom = sameRow ? bottom(last) : (last ? bottom(last) + GAP : 0) + plus.offsetHeight;
    if (plusBottom <= height) {
      return count;
    }
  }
  return 0;
}

// Nivel e intereses de la tarjeta del perfil. `fit` (escritorio): se muestran sólo los chips que
// entran enteros en el espacio que queda; el resto va en un chip "+N" que abre la lista completa.
// Así nunca queda un interés cortado.
export default function ProfileInterests({ items, label, fit = false }) {
  const { t } = useI18n();
  const box = useRef(null);
  const measure = useRef(null);
  const [visible, setVisible] = useState(items.length);
  // Alto de una fila de chips: el espacio mínimo que se reserva, así siempre se ve una fila entera.
  const [rowHeight, setRowHeight] = useState(0);
  const [open, setOpen] = useState(null);

  useLayoutEffect(() => {
    if (!fit) {
      setVisible(items.length);
      return undefined;
    }
    const update = () => {
      if (box.current && measure.current) {
        const row = measure.current.querySelector("[data-plus]").offsetHeight;
        setRowHeight(row);
        setVisible(fittingCount(measure.current, Math.max(box.current.clientHeight, row)));
      }
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(box.current);
    return () => observer.disconnect();
  }, [fit, items]);

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    const onKeyDown = (event) => event.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const hidden = items.slice(visible);

  function toggle(event) {
    if (open) {
      setOpen(null);
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    setOpen({ left: rect.left, top: rect.bottom + 8 });
  }

  return (
    <div
      ref={box}
      style={fit ? { minHeight: rowHeight } : undefined}
      className={fit ? "relative flex-1 overflow-hidden [contain:size]" : "relative"}
    >
      <ul className="m-0 flex list-none flex-wrap gap-2 p-0" aria-label={label}>
        {items.slice(0, visible).map((item) => (
          <li key={item.key}>
            <Chip item={item} />
          </li>
        ))}
        {hidden.length > 0 && (
          <li>
            <button
              type="button"
              aria-expanded={Boolean(open)}
              aria-label={t("profile.moreInterestsLabel", { count: hidden.length })}
              onClick={toggle}
              className="tm-tag border-dashed hover:bg-surface short:py-1"
            >
              {t("profile.moreInterests", { count: hidden.length })}
            </button>
          </li>
        )}
      </ul>
      {fit && (
        <ul
          ref={measure}
          aria-hidden="true"
          className="pointer-events-none invisible absolute inset-x-0 top-0 m-0 flex list-none flex-wrap gap-2 p-0"
        >
          {items.map((item) => (
            <li key={item.key} data-chip>
              <Chip item={item} />
            </li>
          ))}
          <li data-plus className="absolute">
            <span className={CHIP}>{t("profile.moreInterests", { count: items.length })}</span>
          </li>
        </ul>
      )}
      {open && (
        <>
          <button
            type="button"
            tabIndex={-1}
            aria-label={t("streak.close")}
            onClick={() => setOpen(null)}
            className="fixed inset-0 z-40 cursor-default"
          />
          <ul
            style={{ left: open.left, top: open.top }}
            className="fixed z-50 m-0 flex w-72 animate-page-in list-none flex-wrap gap-2 rounded-tile border border-border bg-raised p-3 shadow-modal"
          >
            {hidden.map((item) => (
              <li key={item.key}>
                <Chip item={item} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
