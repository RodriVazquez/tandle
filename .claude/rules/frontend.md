---
description: Convenciones del SPA React (rutas, estado, estilos, i18n, accesibilidad)
paths:
  - "client/**"
---

# Frontend

- React Router 7 en modo declarativo: todo se importa de `"react-router"` (`BrowserRouter`,
  `Routes`, `Route`, `Link`, `NavLink`, `useNavigate`). No instales `react-router-dom`.
- Registro de rutas: cada archivo de `client/src/pages/**` que es una página exporta
  `export const route = { path, layout, guard }` (`layout`: `bare` | `app`; `guard`: `public` |
  `auth` | `verified` | `onboarded` | `placed` | `admin`) y un componente por defecto. `main.jsx` los
  descubre con `import.meta.glob("./pages/**/*.jsx", { eager: true })`; los archivos sin `route`
  (subcomponentes) se ignoran.
- Tiempo real y avisos globales: `client/src/components/RealtimeRoot.jsx` envuelve todos los layouts,
  llama `useRealtime()` (de `lib/socket.js`, conecta con un usuario verificado y desconecta al salir)
  y monta solo cada overlay de `client/src/components/overlays/*.jsx` (`import.meta.glob`). Un aviso
  global nuevo = un archivo en `overlays/` que se suscribe a su evento; nunca se monta en `AppShell`.
- Mientras `useMe()` carga, `RequireAuth` muestra sólo un spinner (`role="status"`), sin la barra.
- Estado de servidor sólo en TanStack Query (`useQuery`/`useMutation`); los eventos de socket
  actualizan la caché con `queryClient.setQueryData`. Estado local con `useState`. Sin store global.
- Toda llamada HTTP pasa por `client/src/lib/api.js` (agrega `X-Tandem-Client: 1`, desarma
  `{ data }` y lanza `ApiError(code, status)`).
- Cada lista y cada pantalla async tiene tres estados explícitos: cargando (skeleton), vacía (texto
  + acción) y error (mensaje + "Reintentar").
- Colores, radios y sombras sólo por tokens (`bg-surface`, `text-text-muted`, `rounded-card`…).
  Nada de hex ni px sueltos en componentes.
- Textos sólo vía `t("clave")`; claves nuevas en `es.json` y `en.json` en el mismo cambio.
- Accesibilidad: un `h1` por pantalla, `label` en cada input, botones reales (`<button>`), foco
  visible, objetivos ≥ 44 px (`min-h-11`), estado de presencia como texto accesible además del
  color, diálogos con foco atrapado y Escape para cerrar.
- El tema se guarda en `localStorage["tandem.theme"]` (`system|light|dark`) y en el perfil; el
  script inline de `client/index.html` lo aplica antes del primer pintado. No lo muevas.
- Usá los `data-testid` y `data-status` del contrato de UI del blueprint (§6): los specs E2E los
  leen.
