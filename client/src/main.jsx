import "@fontsource-variable/plus-jakarta-sans";
import "./styles.css";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router";
import AppShell, { NotFound, TabPlaceholder } from "./components/AppShell.jsx";
import RealtimeRoot from "./components/RealtimeRoot.jsx";
import RequireAuth from "./components/RequireAuth.jsx";
import { I18nProvider } from "./i18n/index.jsx";

const pages = import.meta.glob("./pages/**/*.jsx", { eager: true });

const registered = Object.values(pages)
  .filter((mod) => mod.route)
  .map((mod) => ({ ...mod.route, Component: mod.default }));

const TAB_PLACEHOLDERS = [
  { path: "/descubrir", titleKey: "nav.discover", guard: "placed" },
  { path: "/amigos", titleKey: "nav.friends", guard: "onboarded" },
  { path: "/practicar", titleKey: "nav.practice", guard: "onboarded" },
  { path: "/perfil", titleKey: "nav.profile", guard: "onboarded" },
];

const placeholders = TAB_PLACEHOLDERS.filter(
  (tab) => !registered.some((page) => page.path === tab.path),
).map((tab) => ({
  path: tab.path,
  layout: "app",
  guard: tab.guard,
  Component: () => <TabPlaceholder titleKey={tab.titleKey} />,
}));

const bareRoutes = registered.filter((r) => r.layout === "bare");
const appRoutes = [...registered.filter((r) => r.layout === "app"), ...placeholders];

// El layout "app" ya garantiza "onboarded"; "placed" y "admin" agregan su guarda adentro.
function withGuard(r) {
  const element = <r.Component />;
  if (r.guard === "public" || (r.guard === "onboarded" && r.layout === "app")) {
    return element;
  }
  return <RequireAuth guard={r.guard}>{element}</RequireAuth>;
}

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1 } },
});

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <BrowserRouter>
          <RealtimeRoot>
            <Routes>
              {bareRoutes.map((r) => (
                <Route key={r.path} path={r.path} element={withGuard(r)} />
              ))}
              <Route
                element={
                  <RequireAuth guard="onboarded">
                    <AppShell />
                  </RequireAuth>
                }
              >
                {appRoutes.map((r) => (
                  <Route key={r.path} path={r.path} element={withGuard(r)} />
                ))}
              </Route>
              <Route path="*" element={<NotFound />} />
            </Routes>
          </RealtimeRoot>
        </BrowserRouter>
      </I18nProvider>
    </QueryClientProvider>
  </StrictMode>,
);
