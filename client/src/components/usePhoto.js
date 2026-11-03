import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api.js";

const UPLOAD_ERRORS = {
  PAYLOAD_TOO_LARGE: "onboarding.avatar.tooLarge",
  UNSUPPORTED_MEDIA: "onboarding.avatar.unsupported",
};

// Subir, cambiar o quitar la foto de perfil. Cada respuesta trae el usuario actualizado y lo deja en
// la caché de ["me"]; `onUser` recibe ese usuario (por ejemplo, para el estado local de un editor).
export function usePhoto(onUser) {
  const queryClient = useQueryClient();
  const done = (data) => {
    queryClient.setQueryData(["me"], data.user);
    onUser?.(data.user);
  };
  const upload = useMutation({
    mutationFn: (file) => {
      const form = new FormData();
      form.append("avatar", file);
      return api.post("/api/me/avatar", form);
    },
    onSuccess: done,
  });
  const remove = useMutation({
    mutationFn: () => api.del("/api/me/avatar"),
    onSuccess: done,
  });

  const error = upload.error ?? remove.error;
  return {
    upload: (file) => {
      remove.reset();
      upload.mutate(file);
    },
    remove: () => {
      upload.reset();
      remove.mutate();
    },
    pending: upload.isPending || remove.isPending,
    uploading: upload.isPending,
    errorKey: error ? (UPLOAD_ERRORS[error.code] ?? "common.error") : null,
  };
}
