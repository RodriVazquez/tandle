import { useLayoutEffect, useRef, useState } from "react";
import Chevron from "../../components/Chevron.jsx";
import { useI18n } from "../../i18n/index.jsx";

// Cuántos amigos se ven enteros antes de desplazar.
const VISIBLE = 2;

// Cuántos amigos quedan (total o parcialmente) por debajo de lo visible de la lista.
function countBelow(node) {
  const bottom = node.scrollTop + node.clientHeight;
  return [...node.children].filter((item) => item.offsetTop + item.offsetHeight > bottom + 2)
    .length;
}

// Lista de amigos, igual en todos los tamaños: se ven enteros los dos primeros (con toda su
// información) y el resto se ve desplazando dentro de la lista. Si hay más abajo, "N amigos más" lo
// avisa debajo de la lista (sin tapar a nadie); al tocarlo baja hasta el siguiente.
export default function FriendsList({ count, children }) {
  const { t } = useI18n();
  const list = useRef(null);
  const [maxHeight, setMaxHeight] = useState(null);
  const [hidden, setHidden] = useState(0);
  const limited = count > VISIBLE;

  function updateHidden() {
    if (list.current) {
      setHidden(countBelow(list.current));
    }
  }

  // El alto de la lista es el de los dos primeros amigos; se vuelve a medir si cambian (un aviso de
  // invitación, el último mensaje) o cambia el ancho.
  // biome-ignore lint/correctness/useExhaustiveDependencies: con otra cantidad hay filas nuevas que observar.
  useLayoutEffect(() => {
    const node = list.current;
    if (!limited || !node) {
      setMaxHeight(null);
      setHidden(0);
      return undefined;
    }
    const measure = () => {
      const items = [...node.children].slice(0, VISIBLE);
      const height = items.reduce((sum, item) => sum + item.offsetHeight, 0);
      setMaxHeight(height);
      requestAnimationFrame(() => setHidden(countBelow(node)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    for (const item of node.children) {
      observer.observe(item);
    }
    return () => observer.disconnect();
  }, [limited, count]);

  function showNext() {
    const node = list.current;
    const next = [...(node?.children ?? [])].find(
      (item) => item.offsetTop + item.offsetHeight > node.scrollTop + node.clientHeight + 2,
    );
    if (next) {
      node.scrollTo({
        top: next.offsetTop + next.offsetHeight - node.clientHeight,
        behavior: "smooth",
      });
    }
  }

  return (
    <div>
      <ul
        ref={list}
        onScroll={limited ? updateHidden : undefined}
        style={maxHeight ? { maxHeight } : undefined}
        className={`relative flex flex-col border-b-2 border-border ${
          limited
            ? "overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            : ""
        }`}
      >
        {children}
      </ul>
      {limited && hidden > 0 && (
        <div className="flex animate-page-in justify-center pt-3">
          <button
            type="button"
            onClick={showNext}
            className="tm-press flex min-h-10 items-center gap-1.5 rounded-full border-2 border-outline bg-raised px-4 text-sm font-bold"
          >
            {hidden === 1 ? t("friends.moreOne") : t("friends.moreMany", { count: hidden })}
            <Chevron className="h-4 w-4 rotate-90" />
          </button>
        </div>
      )}
    </div>
  );
}
