import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useI18n } from "../i18n/index.jsx";
import { api } from "./api.js";
import { applyTheme } from "./theme.js";

// Cambiar tema o idioma de la interfaz: se aplica al instante y se guarda en el perfil. Lo usan
// Preferencias (Perfil) y la barra superior de escritorio, así las dos quedan sincronizadas.
export function usePreferences() {
  const { setLang } = useI18n();
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: (body) => api.patch("/api/me/profile", body),
    onSuccess: (data) => queryClient.setQueryData(["me"], data.user),
  });

  // El usuario en caché se actualiza antes de la respuesta: así la píldora de Preferencias y los
  // botones de la barra se mueven al instante, aunque el cambio venga del otro lado.
  function remember(fields) {
    queryClient.setQueryData(["me"], (user) => (user ? { ...user, ...fields } : user));
  }

  function chooseTheme(theme) {
    applyTheme(theme);
    remember({ theme });
    save.mutate({ theme });
  }

  function chooseLanguage(uiLanguage) {
    setLang(uiLanguage);
    remember({ uiLanguage });
    save.mutate({ uiLanguage });
  }

  return { chooseTheme, chooseLanguage, error: save.error };
}
