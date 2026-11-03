import { expect, test } from "@playwright/test";
import { closeDb, createMatch, createReadyUser, db, loginContext } from "./helpers.js";

// Traducciones contextuales en la sesión tándem. El servidor E2E no tiene clave de IA: el caso
// "no disponible" usa el servidor real; las respuestas con traducción y con el cupo agotado se
// simulan interceptando la ruta, así el test nunca llama a la API de verdad.
// Tiempos E2E (playwright.config.js): la sesión dura 20 s, así que el flujo es corto.
// Los specs comparten proceso y el pool de helpers.js: el closeDb de un spec anterior lo cierra.
test.beforeAll(() => db.initialize());
test.afterAll(closeDb);

test("traducir un mensaje en la burbuja, ocultarlo y llegar al límite", async ({ browser }) => {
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
  // La sesión arranca en inglés (lo aprende B): A, nativa de inglés, no ve "traducir" en ese mensaje.
  await expect(
    pageA
      .getByTestId("message")
      .filter({ hasText: "I went to the river bank!" })
      .getByRole("button", { name: /^Traducir/ }),
  ).toHaveCount(0);

  // B toca el botón de traducir del mensaje de A (respuesta simulada): la traducción aparece
  // dentro de la misma burbuja. Se pide el mensaje entero.
  const sent = [];
  await pageB.route("**/api/ai/translations", async (route) => {
    sent.push(route.request().postDataJSON());
    await route.fulfill({
      json: {
        data: {
          text: "I went to the river bank!",
          translation: "¡Fui a la orilla del río!",
          note: null,
          usage: { dailyLimit: 10, remainingToday: 9, resetAt: new Date().toISOString() },
        },
      },
    });
  });
  const first = pageB.getByTestId("message").filter({ hasText: "I went to the river bank!" });
  const translateFirst = first.getByRole("button", {
    name: "Traducir «I went to the river bank!»",
  });
  await translateFirst.click();
  await expect(first.getByTestId("translation-result")).toHaveText("¡Fui a la orilla del río!");
  await expect(translateFirst).toHaveAttribute("aria-pressed", "true");
  const messageId = (await db("session_messages").where({ session_id: sessionId }).first()).id;
  expect(sent).toEqual([{ sessionId, messageId }]);

  // Tocarlo de nuevo oculta la traducción sin volver a pedirla; vuelve a verse al tocarlo otra vez.
  await translateFirst.click();
  await expect(first.getByTestId("translation-result")).toHaveCount(0);
  await translateFirst.click();
  await expect(first.getByTestId("translation-result")).toBeVisible();
  expect(sent).toHaveLength(1);

  // Tocar en otra parte de la pantalla (no en el campo para escribir) también la oculta.
  await pageB.getByLabel("Mensaje").click();
  await expect(first.getByTestId("translation-result")).toBeVisible();
  await pageB.getByTestId("session-language").click();
  await expect(first.getByTestId("translation-result")).toHaveCount(0);

  // Cupo agotado (respuesta simulada) en otro mensaje: aviso con la hora y la sugerencia de Plus.
  await pageA.getByLabel("Mensaje").fill("See you tomorrow");
  await pageA.getByRole("button", { name: "Enviar", exact: true }).click();
  const second = pageB.getByTestId("message").filter({ hasText: "See you tomorrow" });
  await expect(second).toBeVisible();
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
  await second.getByRole("button", { name: "Traducir «See you tomorrow»" }).click();
  await expect(second.getByRole("alert")).toContainText(
    "Llegaste al límite de traducciones de hoy",
  );
  await expect(second.getByRole("alert")).toContainText("Con Plus tienes 50 por día.");

  // Tocar en otra parte de la pantalla oculta el aviso.
  await pageB.getByTestId("session-language").click();
  await expect(second.getByRole("alert")).toHaveCount(0);

  // Sin clave de IA (servidor real): al reintentar, "no disponible", y no se descontó nada.
  await pageB.unroute("**/api/ai/translations");
  await second.getByRole("button", { name: "Traducir «See you tomorrow»" }).click();
  await expect(second.getByRole("alert")).toHaveText("La traducción no está disponible ahora.");
  expect(await db("ai_usage").where({ user_id: b.id })).toHaveLength(0);

  await contextA.close();
  await contextB.close();
});
