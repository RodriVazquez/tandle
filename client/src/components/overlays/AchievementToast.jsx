import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";
import { useSocketEvent } from "../../lib/socket.js";
import AchievementIcon from "../AchievementIcon.jsx";

const VISIBLE_MS = 4000;
const PROGRESS_KEY = ["progress"];

// Aviso global de logro: se anuncia por role="status" sin robar el foco. La región está siempre
// montada para que los lectores de pantalla la registren antes de que cambie el texto. Adelante va el
// ícono del logro (el mismo de Perfil), que hace su animación una vez al aparecer.
export default function AchievementToast() {
  const { t, lang } = useI18n();
  const queryClient = useQueryClient();
  const [toast, setToast] = useState(null);

  useSocketEvent("achievement:unlocked", async ({ key }) => {
    await queryClient.invalidateQueries({ queryKey: PROGRESS_KEY });
    let progress;
    try {
      progress = await queryClient.fetchQuery({
        queryKey: PROGRESS_KEY,
        queryFn: () => api.get("/api/me/progress"),
      });
    } catch {
      return;
    }
    const achievement = progress.achievements.find((item) => item.key === key);
    if (achievement) {
      setToast({ id: Date.now(), achievement });
    }
  });

  useEffect(() => {
    if (!toast) {
      return undefined;
    }
    const timer = setTimeout(() => setToast(null), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  const name = toast && (lang === "en" ? toast.achievement.nameEn : toast.achievement.nameEs);
  return (
    <div
      role="status"
      data-testid="achievement-toast"
      className="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-4"
    >
      {toast && (
        <p className="flex max-w-[440px] items-center gap-3 rounded-card border border-accent bg-surface py-2.5 pr-4 pl-2.5 font-semibold shadow-modal">
          <AchievementIcon key={toast.id} achievementKey={toast.achievement.key} wiggling />
          {t("achievement.unlocked", { name })}
        </p>
      )}
    </div>
  );
}
