import { expect, test } from "@playwright/test";
import { closeDb, createMatch, createReadyUser, db, loginContext } from "./helpers.js";

// Contrato del paso 33: diálogo de extensión y notas de voz en la sesión extendida.
// Tiempos E2E (playwright.config.js): sesión 20 s, ventana de extensión 15 s.
// La nota se sube con page.request (multipart) para no depender de un micrófono real.
// Los specs comparten proceso y el pool de helpers.js: el closeDb de un spec anterior lo cierra.
test.beforeAll(() => db.initialize());
test.afterAll(closeDb);

test("los dos extienden y se mandan una nota de voz", async ({ browser }) => {
  const a = await createReadyUser({ native: "es", learning: "en", displayName: "Ana Extiende" });
  const b = await createReadyUser({ native: "en", learning: "es", displayName: "Bruno Extiende" });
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
  const sessionId = Number(new URL(pageA.url()).pathname.split("/").pop());

  // Antes del fin no se puede grabar.
  for (const page of [pageA, pageB]) {
    await expect(page.getByTestId("session-language")).toBeVisible();
    await expect(page.getByRole("button", { name: "Grabar nota de voz" })).toHaveCount(0);
  }

  // Al llegar el fin los dos ven la propuesta y extienden.
  for (const page of [pageA, pageB]) {
    const dialog = page.getByRole("dialog", { name: "¿Extender la sesión?" });
    await expect(dialog).toBeVisible({ timeout: 30000 });
  }
  await pageA.getByRole("button", { name: "Extender", exact: true }).click();
  await expect(pageA.getByText("Esperando a tu compañero…")).toBeVisible();
  await pageB.getByRole("button", { name: "Extender", exact: true }).click();

  for (const page of [pageA, pageB]) {
    await expect(page.getByRole("dialog", { name: "¿Extender la sesión?" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Grabar nota de voz" })).toBeVisible();
  }

  // A sube una nota: los dos la ven como <audio> sin recargar.
  const res = await pageA.request.post(`/api/sessions/${sessionId}/voice`, {
    multipart: {
      audio: { name: "nota.webm", mimeType: "audio/webm", buffer: Buffer.from("nota-de-prueba") },
      durationMs: "1500",
    },
    headers: { "X-Tandem-Client": "1" },
  });
  expect(res.status()).toBe(201);
  for (const page of [pageA, pageB]) {
    await expect(page.locator('[data-testid="message"][data-kind="voice"] audio')).toHaveCount(1);
  }

  await pageA.getByRole("button", { name: "Salir", exact: true }).click();
  await pageA.getByRole("dialog").getByRole("button", { name: "Sí, salir" }).click();
  await contextA.close();
  await contextB.close();
});
