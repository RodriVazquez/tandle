import "@fontsource-variable/plus-jakarta-sans";
import "./styles.css";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router";
import AppShell, { NotFound, TabPlaceholder } from "./components/AppShell.jsx";
import { I18nProvider } from "./i18n/index.jsx";

const pages = import.meta.glob("./pages/**/*.jsx", { eager: true });

const registered = Object.values(pages)
  .filter((mod) => mod.route)
  .map((mod) => ({ ...mod.route, Component: mod.default }));

const TAB_PLACEHOLDERS = [
  { path: "/descubrir", titleKey: "nav.discover" },
  { path: "/amigos", titleKey: "nav.friends" },
  { path: "/practicar", titleKey: "nav.practice" },
  { path: "/perfil", titleKey: "nav.profile" },
];

const placeholders = TAB_PLACEHOLDERS.filter(
  (tab) => !registered.some((page) => page.path === tab.path),
).map((tab) => ({
  path: tab.path,
  layout: "app",
  guard: "auth",
  Component: () => <TabPlaceholder titleKey={tab.titleKey} />,
}));

const bareRoutes = registered.filter((r) => r.layout === "bare");
const appRoutes = [...registered.filter((r) => r.layout === "app"), ...placeholders];

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1 } },
});

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <BrowserRouter>
          <Routes>
            {bareRoutes.map((r) => (
              <Route key={r.path} path={r.path} element={<r.Component />} />
            ))}
            <Route element={<AppShell />}>
              {appRoutes.map((r) => (
                <Route key={r.path} path={r.path} element={<r.Component />} />
              ))}
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </I18nProvider>
    </QueryClientProvider>
  </StrictMode>,
);
