import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";

export const route = { path: "/verificar", layout: "bare", guard: "public" };

export default function VerifyEmailPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [failed, setFailed] = useState(false);
  // StrictMode monta dos veces en desarrollo: el token se consume una sola vez.
  const requested = useRef(false);

  useEffect(() => {
    if (requested.current) {
      return;
    }
    requested.current = true;
    if (!token) {
      setFailed(true);
      return;
    }
    api
      .post("/api/auth/verify-email", { token })
      .then(async (data) => {
        // Al entrar desde el mail, la primera carga de /me sale junto con este POST y puede
        // traer al usuario sin verificar. invalidateQueries no cancela una carga sin datos
        // previos: se cancela a mano y se guarda el usuario que devolvió el servidor.
        await queryClient.cancelQueries({ queryKey: ["me"] });
        queryClient.setQueryData(["me"], data.user);
        navigate("/bienvenida", { replace: true });
      })
      .catch(() => setFailed(true));
  }, [token, navigate, queryClient]);

  if (!failed) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col justify-center gap-4 px-4">
        <h1 className="tm-title">{t("auth.verify.verifying")}</h1>
        <p role="status" className="text-text-muted">
          {t("common.loading")}
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col justify-center gap-4 px-4">
      <h1 className="tm-title">{t("auth.verify.invalid")}</h1>
      <Link
        to="/entrar"
        className="inline-flex min-h-11 items-center font-bold underline underline-offset-4"
      >
        {t("auth.login.title")}
      </Link>
    </main>
  );
}
