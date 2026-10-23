import { useQueryClient } from "@tanstack/react-query";
import { useRealtime, useSocketEvent } from "../lib/socket.js";
import MatchModal, { showMatch } from "./MatchModal.jsx";

// Cada aviso global es un archivo en overlays/ que se suscribe solo a sus eventos; se montan
// todos acá, así agregar uno no toca este archivo.
const overlays = Object.entries(import.meta.glob("./overlays/*.jsx", { eager: true }));

// Envuelve todos los layouts (bare y app): las páginas sin barra también tienen socket.
export default function RealtimeRoot({ children }) {
  const queryClient = useQueryClient();
  useRealtime();

  useSocketEvent("match:new", ({ matchId, user }) => {
    queryClient.invalidateQueries({ queryKey: ["friends"] });
    showMatch(matchId, user);
  });

  useSocketEvent("friend:removed", () => {
    queryClient.invalidateQueries({ queryKey: ["friends"] });
  });

  return (
    <>
      {children}
      <MatchModal />
      {overlays.map(([path, mod]) => {
        const Overlay = mod.default;
        return <Overlay key={path} />;
      })}
    </>
  );
}
