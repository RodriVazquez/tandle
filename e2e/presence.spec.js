import { expect, test } from "@playwright/test";
import {
  CLIENT_HEADER,
  closeDb,
  createMatch,
  createReadyUser,
  db,
  loginContext,
} from "./helpers.js";

// Contrato del paso 22: presencia en vivo entre dos personas y aviso de match sin recargar.
// Los specs comparten proceso y el pool de helpers.js: el closeDb de un spec anterior lo cierra.
test.beforeAll(() => db.initialize());
test.afterAll(closeDb);

test("el estado del amigo cambia en vivo: available, busy y offline", async ({ browser }) => {
  const a = await createReadyUser({ native: "es", learning: "en", displayName: "Alba E2E" });
  const b = await createReadyUser({ native: "en", learning: "es", displayName: "Bruno E2E" });
  await createMatch(a, b);

  const contextA = await loginContext(browser, a);
  const pageA = await contextA.newPage();
  await pageA.goto("/amigos");
  const statusB = pageA.getByTestId(`status-${b.id}`);
  await expect(statusB).toHaveAttribute("data-status", "offline");
  await expect(statusB).toContainText("Desconectado");

  const contextB = await loginContext(browser, b);
  const pageB = await contextB.newPage();
  await pageB.goto("/amigos");
  await expect(statusB).toHaveAttribute("data-status", "available");
  await expect(statusB).toContainText("Disponible");

  const busySwitch = pageB.getByRole("switch", { name: "No disponible" });
  await busySwitch.click();
  await expect(busySwitch).toHaveAttribute("aria-checked", "true");
  await expect(statusB).toHaveAttribute("data-status", "busy");
  await expect(statusB).toContainText("Ocupado");

  await contextB.close();
  await expect(statusB).toHaveAttribute("data-status", "offline");
  await contextA.close();
});

test("un like mutuo avisa en vivo y muestra un único diálogo", async ({ browser }) => {
  // Interés exclusivo "art": ningún otro usuario de la base aparece en el feed de D.
  const c = await createReadyUser({
    native: "es",
    learning: "en",
    displayName: "Clara E2E",
    interests: ["art"],
  });
  const d = await createReadyUser({
    native: "en",
    learning: "es",
    displayName: "Dan E2E",
    interests: ["art"],
  });

  const contextC = await loginContext(browser, c);
  const like = await contextC.request.post(`/api/discover/${d.id}/like`, {
    headers: CLIENT_HEADER,
  });
  expect(like.status()).toBe(200);
  const pageC = await contextC.newPage();
  await pageC.goto("/amigos");
  await expect(pageC.getByText(/Todavía no tienes amigos/)).toBeVisible();

  const contextD = await loginContext(browser, d);
  const pageD = await contextD.newPage();
  await pageD.goto("/descubrir");
  await expect(pageD.getByTestId("candidate")).toContainText("Clara E2E");
  await pageD.getByRole("button", { name: "Quiero practicar", exact: true }).click();

  // C, que estaba en /amigos, recibe match:new: ve el diálogo y a D en la lista sin recargar.
  await expect(pageC.getByRole("dialog", { name: "¡Nuevo match!" })).toBeVisible();
  await expect(pageC.getByTestId(`friend-${d.id}`)).toBeVisible();

  // D recibe la respuesta del like y también match:new: se esperan las dos señales.
  const dialogD = pageD.getByRole("dialog", { name: "¡Nuevo match!" });
  await expect(dialogD).toBeVisible();
  await expect
    .poll(async () => {
      const res = await pageD.request.get("/api/friends");
      return (await res.json()).data.map((friend) => friend.userId);
    })
    .toContain(c.id);
  // Margen fijo que pide el blueprint para que match:new termine de procesarse en D.
  await pageD.waitForTimeout(500);
  await expect(dialogD).toHaveCount(1);

  await contextC.close();
  await contextD.close();
});

test("un usuario sin amigos ve el estado vacío", async ({ browser }) => {
  const lonely = await createReadyUser({ interests: ["fashion"] });
  const context = await loginContext(browser, lonely);
  const page = await context.newPage();
  await page.goto("/amigos");
  await expect(page.getByText(/Todavía no tienes amigos/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Ir a Descubrir" })).toBeVisible();
  await context.close();
});

test("entrar y cerrar sesión desde la web se ve en vivo, sin recargar", async ({ browser }) => {
  const a = await createReadyUser({ native: "es", learning: "en", displayName: "Mateo E2E" });
  const b = await createReadyUser({ native: "en", learning: "es", displayName: "Emma E2E" });
  await createMatch(a, b);

  const contextA = await loginContext(browser, a);
  const pageA = await contextA.newPage();
  await pageA.goto("/amigos");
  const statusB = pageA.getByTestId(`status-${b.id}`);
  await expect(statusB).toHaveAttribute("data-status", "offline");

  // Sin sesión iniciada: entra con el formulario y sale con el botón de Perfil, dos veces.
  const contextB = await browser.newContext({
    locale: "es-AR",
    viewport: { width: 390, height: 844 },
  });
  const pageB = await contextB.newPage();
  for (let round = 0; round < 2; round++) {
    await pageB.goto("/entrar");
    await pageB.getByLabel("Correo electrónico").fill(b.email);
    await pageB.getByLabel("Contraseña").fill(b.password);
    await pageB.getByRole("button", { name: "Iniciar sesión", exact: true }).click();
    await expect(statusB).toHaveAttribute("data-status", "available");

    await pageB.goto("/perfil");
    await pageB.getByRole("button", { name: "Cerrar sesión" }).first().click();
    await pageB.waitForURL((url) => url.pathname === "/");
    await expect(statusB).toHaveAttribute("data-status", "offline");
  }
  await contextB.close();
  await contextA.close();
});
