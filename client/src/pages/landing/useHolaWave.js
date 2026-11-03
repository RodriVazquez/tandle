import { useEffect, useRef } from "react";

const LIFT = 26; // cuánto sube el más cercano (px)
const GROW = 0.16; // cuánto crece (16 %)
const TILT = 7; // cuánto se inclina hacia el cursor (grados)

// El giro de la ola se suma al giro propio de cada saludo (`data-tilt`).
function shape(li, f, side) {
  const tilt = Number(li.dataset.tilt ?? 0);
  li.style.top = `${(-LIFT * f).toFixed(1)}px`;
  li.style.scale = (1 + GROW * f).toFixed(3);
  li.style.rotate = `${(tilt + TILT * f * side).toFixed(1)}deg`;
}

function centerOf(li) {
  const r = li.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

// Ola de los "Hola". Con el mouse: los más cercanos al
// cursor suben, crecen y se inclinan hacia él, y el efecto se apaga con la distancia. Con un toque:
// una ola recorre los "Hola" desde ese punto. Con "reducir movimiento" no se mueven.
export default function useHolaWave() {
  const ref = useRef(null);

  useEffect(() => {
    const banner = ref.current;
    if (!banner) return undefined;
    const holas = Array.from(banner.querySelectorAll("li"));
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const timers = new Set();
    let frame = 0;
    let pointer = null;
    const reach = () => Math.max(90, banner.clientWidth * 0.12);

    function follow() {
      frame = 0;
      if (!pointer) return;
      const s = reach();
      for (const li of holas) {
        const c = centerOf(li);
        const dx = pointer.x - c.x;
        const dy = (pointer.y - c.y) * 1.6;
        const f = Math.exp(-(dx * dx + dy * dy) / (2 * s * s));
        shape(li, f, Math.sign(dx) || 0);
      }
    }
    function later(fn, ms) {
      const id = setTimeout(() => {
        timers.delete(id);
        fn();
      }, ms);
      timers.add(id);
    }

    function onMove(e) {
      if (calm.matches || e.pointerType !== "mouse") return;
      pointer = { x: e.clientX, y: e.clientY };
      if (!frame) frame = requestAnimationFrame(follow);
    }
    function onLeave() {
      pointer = null;
      for (const li of holas) shape(li, 0, 0);
    }
    function onDown(e) {
      if (calm.matches || e.pointerType === "mouse") return;
      for (const li of holas) {
        const c = centerOf(li);
        const d = Math.hypot(c.x - e.clientX, (c.y - e.clientY) * 1.6);
        later(() => {
          shape(li, 1, Math.sign(c.x - e.clientX) || 0);
          later(() => shape(li, 0, 0), 220);
        }, d * 0.9);
      }
    }

    banner.addEventListener("pointermove", onMove);
    banner.addEventListener("pointerleave", onLeave);
    banner.addEventListener("pointerdown", onDown);
    return () => {
      banner.removeEventListener("pointermove", onMove);
      banner.removeEventListener("pointerleave", onLeave);
      banner.removeEventListener("pointerdown", onDown);
      cancelAnimationFrame(frame);
      for (const id of timers) clearTimeout(id);
    };
  }, []);

  return ref;
}
