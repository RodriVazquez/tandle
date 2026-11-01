import { expect, test } from "@playwright/test";
import { closeDb, createMatch, createReadyUser, db, loginContext } from "./helpers.js";

// Traducciones contextuales en la sesión tándem. El servidor E2E no tiene clave de IA: el caso
// "no disponible" usa el servidor real; las respuestas con traducción y con el cupo agotado se
// simulan interceptando la ruta, así el test nunca llama a la API de verdad.
// Tiempos E2E (playwright.config.js): la sesión dura 20 s, así que el flujo es corto.
// Los specs comparten proceso y el pool de helpers.js: el closeDb de un spec anterior lo cierra.
test.beforeAll(() => db.initialize());
test.afterAll(closeDb);

test("traducir una palabra, el mensaje entero y llegar al límite", async ({ browser }) => {
  const a = await createReadyUser({ native: "en", learning: "es", displayName: "Amy Traduce" });
  const b = await createReadyUser({ native: "es", learning: "en", displayName: "Beto Traduce" });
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
  const sessionId = Number(new URL(pageB.url()).pathname.split("/").pop());

  await pageA.getByLabel("Mensaje").fill("I went to the river bank!");
  await pageA.getByRole("button", { name: "Enviar", exact: true }).click();
  await expect(pageB.getByText("I went to the river bank!")).toBeVisible();

  // B abre la hoja sobre el mensaje de A: ve las palabras sin puntuación y "Todo el mensaje".
  await pageB.getByRole("button", { name: "Traducir «I went to the river bank!»" }).click();
  const sheet = pageB.getByRole("dialog", { name: "Traducir" });
  await expect(sheet).toBeVisible();
  for (const word of ["went", "river", "bank"]) {
    await expect(sheet.getByRole("button", { name: word, exact: true })).toBeVisible();
  }

  // Traducción de una palabra (respuesta simulada): se ve con su nota y el cupo restante.
  const sent = [];
  await pageB.route("**/api/ai/translations", async (route) => {
    sent.push(route.request().postDataJSON());
    await route.fulfill({
      json: {
        data: {
          text: "bank",
          translation: "orilla",
          note: "Acá es el borde del río.",
          usage: { dailyLimit: 10, remainingToday: 9, resetAt: new Date().toISOString() },
        },
      },
    });
  });
  await sheet.getByRole("button", { name: "bank", exact: true }).click();
  const result = sheet.getByTestId("translation-result");
  await expect(result).toContainText("orilla");
  await expect(result).toContainText("Acá es el borde del río.");
  await expect(result).toContainText("Te quedan 9 traducciones hoy");
  const messageId = (await db("session_messages").where({ session_id: sessionId }).first()).id;
  expect(sent).toEqual([{ sessionId, messageId, text: "bank" }]);

  // Cupo agotado (respuesta simulada): aviso con la hora y la sugerencia de Plus.
  await pageB.unroute("**/api/ai/translations");
  await pageB.route("**/api/ai/translations", (route) =>
    route.fulfill({
      status: 429,
      json: {
        error: {
          code: "LIMIT_REACHED",
          message: "Llegaste al límite",
          details: { resetAt: new Date().toISOString() },
        },
      },
    }),
  );
  await sheet.getByRole("button", { name: "river", exact: true }).click();
  await expect(sheet.getByRole("alert")).toContainText("Llegaste al límite de traducciones de hoy");
  await expect(sheet.getByRole("alert")).toContainText("Con Plus tienes 50 por día.");

  // Sin clave de IA (servidor real): "no disponible", y no se descontó nada.
  await pageB.unroute("**/api/ai/translations");
  await sheet.getByRole("button", { name: "Todo el mensaje" }).click();
  await expect(sheet.getByRole("alert")).toHaveText("La traducción no está disponible ahora.");
  expect(await db("ai_usage").where({ user_id: b.id })).toHaveLength(0);

  // Escape cierra la hoja.
  await pageB.keyboard.press("Escape");
  await expect(sheet).toHaveCount(0);

  await contextA.close();
  await contextB.close();
});
