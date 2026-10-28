import { expect, test } from "@playwright/test";
import { closeDb, createMatch, createReadyUser, db, loginContext } from "./helpers.js";

// Contrato del paso 30: la tarjeta de sugerencias sólo la ve el nativo del idioma activo.
// Tiempos E2E (playwright.config.js): sesión 20 s, cambio de idioma a los 10 s.
// Los specs comparten proceso y el pool de helpers.js: el closeDb de un spec anterior lo cierra.
test.beforeAll(() => db.initialize());
test.afterAll(closeDb);

test("la tarjeta sigue al helper y pide otra pregunta", async ({ browser }) => {
  const a = await createReadyUser({ native: "es", learning: "en", displayName: "Ana Sugiere" });
  const b = await createReadyUser({ native: "en", learning: "es", displayName: "Bea Sugiere" });
  await createMatch(a, b);

  const contextA = await loginContext(browser, a);
  const pageA = await contextA.newPage();
  await pageA.goto("/amigos");
  const contextB = await loginContext(browser, b);
  const pageB = await contextB.newPage();
  await pageB.goto("/amigos");

  const inviteButton = pageA
    .getByTestId(`friend-${b.id}`)
    .getByRole("button", { name: "Invitar a practicar" });
  await expect(inviteButton).toBeEnabled();
  await inviteButton.click();
  await pageB.getByRole("dialog").getByRole("button", { name: "Aceptar" }).click();
  await expect(pageA).toHaveURL(/\/sesion\/\d+$/);
  await expect(pageB).toHaveURL(/\/sesion\/\d+$/);

  // Primera mitad en "es": ayuda A (nativa), así que sólo A ve la tarjeta.
  await expect(pageA.getByTestId("session-language")).toHaveAttribute("data-language", "es");
  const textA = pageA.getByTestId("suggestion-text");
  await expect(textA).toBeVisible();
  await expect(pageB.getByTestId("suggestion")).toHaveCount(0);

  // "Sugiéreme algo" trae otra pregunta: el par no repite mientras queden sin usar.
  const before = await textA.textContent();
  await pageA.getByRole("button", { name: "Sugiéreme algo" }).click();
  await expect(textA).not.toHaveText(before);

  // Al cambiar de fase ayuda B: la tarjeta pasa de A a B.
  await expect(pageB.getByTestId("session-language")).toHaveAttribute("data-language", "en", {
    timeout: 15000,
  });
  await expect(pageB.getByTestId("suggestion-text")).toBeVisible();
  await expect(pageA.getByTestId("suggestion")).toHaveCount(0);

  await pageA.getByRole("button", { name: "Salir", exact: true }).click();
  await pageA.getByRole("dialog").getByRole("button", { name: "Sí, salir" }).click();
  await contextA.close();
  await contextB.close();
});
