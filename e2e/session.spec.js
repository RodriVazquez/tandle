import { expect, test } from "@playwright/test";
import { closeDb, createMatch, createReadyUser, db, loginContext } from "./helpers.js";

// Contrato del paso 27: la pantalla de la sesión tándem entre dos personas.
// Tiempos E2E (playwright.config.js): sesión 20 s, cambio de idioma a los 10 s, gracia 8 s.
// Los specs comparten proceso y el pool de helpers.js: el closeDb de un spec anterior lo cierra.
test.beforeAll(() => db.initialize());
test.afterAll(closeDb);

test("sesión: idioma, chat, cambio de fase, recarga y salida", async ({ browser }) => {
  const a = await createReadyUser({ native: "es", learning: "en", displayName: "Ana Sesión" });
  const b = await createReadyUser({ native: "en", learning: "es", displayName: "Bob Sesión" });
  await createMatch(a, b);

  const contextA = await loginContext(browser, a);
  const pageA = await contextA.newPage();
  await pageA.goto("/amigos");
  const contextB = await loginContext(browser, b);
  const pageB = await contextB.newPage();
  await pageB.goto("/amigos");

  // A invita, B acepta: los dos entran a la misma sesión.
  const inviteButton = pageA
    .getByTestId(`friend-${b.id}`)
    .getByRole("button", { name: "Invitar a practicar" });
  await expect(inviteButton).toBeEnabled();
  await inviteButton.click();
  await pageB.getByRole("dialog").getByRole("button", { name: "Aceptar" }).click();
  await expect(pageA).toHaveURL(/\/sesion\/\d+$/);
  await expect(pageB).toHaveURL(/\/sesion\/\d+$/);

  // Primera fase: el idioma que aprende B (es), con la cuenta regresiva en MM:SS.
  for (const page of [pageA, pageB]) {
    await expect(page.getByTestId("session-language")).toHaveAttribute("data-language", "es");
    await expect(page.getByTestId("session-countdown")).toHaveText(/^\d\d:\d\d$/);
  }

  // A escribe: B ve "está escribiendo…" mientras tanto y el mensaje al enviarlo, sin recargar.
  await pageA.getByLabel("Mensaje").fill("Hola, ¿cómo estás?");
  const activity = pageB.getByTestId("partner-activity");
  await expect(activity).toHaveAttribute("data-status", "typing");
  await expect(activity).toContainText("Ana Sesión está escribiendo");
  await pageA.getByRole("button", { name: "Enviar", exact: true }).click();
  await expect(activity).toHaveCount(0);
  await expect(
    pageB.getByTestId("message").filter({ hasText: "Hola, ¿cómo estás?" }),
  ).toBeVisible();
  await expect(pageB.getByTestId("message").first()).toHaveAttribute("data-kind", "text");

  // A la mitad de la sesión cambia el idioma en los dos.
  for (const page of [pageA, pageB]) {
    await expect(page.getByTestId("session-language")).toHaveAttribute("data-language", "en", {
      timeout: 15000,
    });
  }

  // B recarga dentro de la gracia y vuelve a ver el mensaje.
  await pageB.reload();
  await expect(
    pageB.getByTestId("message").filter({ hasText: "Hola, ¿cómo estás?" }),
  ).toBeVisible();

  // A sale (con confirmación): los dos ven la pantalla final con el motivo.
  await pageA.getByRole("button", { name: "Salir", exact: true }).click();
  await pageA.getByRole("dialog").getByRole("button", { name: "Sí, salir" }).click();
  for (const page of [pageA, pageB]) {
    await expect(page.getByTestId("session-ended")).toHaveAttribute("data-reason", "left");
  }

  await contextA.close();
  await contextB.close();
});
