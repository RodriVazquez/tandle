import { expect, test } from "@playwright/test";
import { closeDb, createMatch, createReadyUser, db, loginContext } from "./helpers.js";

// Contrato del paso 33 (ampliado): notas de voz desde el inicio y diálogo de extensión.
// Tiempos E2E (playwright.config.js): sesión 20 s, ventana de extensión 15 s.
// La nota se sube con page.request (multipart) para no depender de un micrófono real.
// Los specs comparten proceso y el pool de helpers.js: el closeDb de un spec anterior lo cierra.
test.beforeAll(() => db.initialize());
test.afterAll(closeDb);

function sendVoiceNote(page, sessionId) {
  return page.request.post(`/api/sessions/${sessionId}/voice`, {
    multipart: {
      audio: { name: "nota.webm", mimeType: "audio/webm", buffer: Buffer.from("nota-de-prueba") },
      durationMs: "1500",
    },
    headers: { "X-Tandem-Client": "1" },
  });
}

test("se mandan notas de voz desde el inicio y siguen al extender", async ({ browser }) => {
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

  // Las notas de voz están desde el primer minuto, sin extender.
  for (const page of [pageA, pageB]) {
    await expect(page.getByTestId("session-language")).toBeVisible();
    await expect(page.getByRole("button", { name: "Grabar nota de voz" })).toBeVisible();
  }
  expect((await sendVoiceNote(pageA, sessionId)).status()).toBe(201);
  for (const page of [pageA, pageB]) {
    await expect(page.locator('[data-testid="message"][data-kind="voice"] audio')).toHaveCount(1);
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
    // Extendida, la franja dice "Sin límite" en lugar de quedar en 00:00.
    await expect(page.getByTestId("session-no-limit")).toHaveText("Sin límite");
    await expect(page.getByTestId("session-countdown")).toHaveCount(0);
  }

  // Ya extendida, B sube otra: los dos ven las dos notas como <audio> sin recargar.
  expect((await sendVoiceNote(pageB, sessionId)).status()).toBe(201);
  for (const page of [pageA, pageB]) {
    await expect(page.locator('[data-testid="message"][data-kind="voice"] audio')).toHaveCount(2);
  }

  await pageA.getByRole("button", { name: "Salir", exact: true }).click();
  await pageA.getByRole("dialog").getByRole("button", { name: "Sí, salir" }).click();
  await contextA.close();
  await contextB.close();
});
