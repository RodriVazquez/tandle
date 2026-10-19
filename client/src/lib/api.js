import { useQuery } from "@tanstack/react-query";

export class ApiError extends Error {
  constructor(code, status, message, details) {
    super(message ?? code);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

async function readJson(res) {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

export function createApi(fetchImpl = (...args) => globalThis.fetch(...args)) {
  async function request(method, path, body) {
    const headers = {};
    if (method !== "GET") {
      headers["X-Tandem-Client"] = "1";
    }
    const init = { method, headers, credentials: "same-origin" };
    if (body instanceof FormData) {
      // Multipart (subidas): el navegador arma el Content-Type con el boundary.
      init.body = body;
    } else if (body !== undefined) {
      headers["Content-Type"] = "application/json";
      init.body = JSON.stringify(body);
    }
    const res = await fetchImpl(path, init);
    if (res.status === 204) {
      return null;
    }
    const json = await readJson(res);
    if (res.ok) {
      return json?.data ?? null;
    }
    const error = json?.error;
    if (!error) {
      throw new ApiError("INTERNAL", res.status);
    }
    throw new ApiError(error.code, res.status, error.message, error.details);
  }

  return {
    get: (path) => request("GET", path),
    post: (path, body) => request("POST", path, body),
    patch: (path, body) => request("PATCH", path, body),
    del: (path, body) => request("DELETE", path, body),
  };
}

export const api = createApi();

// Usuario actual, o null si no hay sesión.
export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      try {
        const data = await api.get("/api/auth/me");
        return data.user;
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          return null;
        }
        throw error;
      }
    },
    retry: false,
  });
}
