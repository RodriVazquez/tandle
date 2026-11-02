import { expect, test } from "@playwright/test";
import { closeDb, createMatch, createReadyUser, db, loginContext } from "./helpers.js";

// Sugerencias a pedido (reemplaza al contrato del paso 30): cualquiera de los dos pide una pregunta
// y la ve sólo quien la pidió. El servidor E2E no tiene clave de IA, así que la primera llega del
// banco sin descontar; la respuesta de Haiku con palabras clave se simula interceptando la ruta.
// Tiempos E2E (playwright.config.js): la sesión dura 20 s, así que el flujo es corto.
// Los specs comparten proceso y el pool de helpers.js: el closeDb de un spec anterior lo cierra.
test.beforeAll(() => db.initialize());
test.afterAll(closeDb);

test("pedir una pregunta: banco sin IA, palabras clave con IA y cupo de la sesión", async ({
  browser,
}) => {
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

  // Ya no llegan solas: los dos ven la tarjeta vacía con su cupo.
  for (const page of [pageA, pageB]) {
    const card = page.getByTestId("suggestion");
    await expect(card).toContainText("Pide una pregunta armada con lo que vienen hablando");
    await expect(card).toContainText("Te quedan 1 en esta sesión");
    await expect(page.getByTestId("suggestion-text")).toHaveCount(0);
  }

  // Sin IA: B recibe una pregunta del banco en el idioma activo (es), sin palabras clave, y el
  // cupo no baja. A no ve la pregunta de B.
  await pageB.getByRole("button", { name: "Pedir una pregunta" }).click();
  const textB = pageB.getByTestId("suggestion-text");
  await expect(textB).toBeVisible();
  await expect(textB).toHaveAttribute("lang", "es");
  const bankQuestion = await db("topic_questions")
    .where({ text: await textB.textContent() })
    .first();
  expect(bankQuestion.language).toBe("es");
  await expect(pageB.getByTestId("suggestion-keyword")).toHaveCount(0);
  await expect(pageB.getByTestId("suggestion")).toContainText("Te quedan 1 en esta sesión");
  await expect(pageA.getByTestId("suggestion-text")).toHaveCount(0);

  // Con IA (respuesta simulada): A recibe la pregunta con palabras clave que muestran su traducción.
  await pageA.route("**/api/ai/suggestions", (route) =>
    route.request().method() === "POST"
      ? route.fulfill({
          json: {
            data: {
              suggestion: {
                text: "¿Qué banda te gustaría ver en vivo?",
                keywords: [
                  { word: "banda", translation: "band" },
                  { word: "en vivo", translation: "live" },
                ],
                language: "es",
                source: "ai",
              },
              usage: { limit: 1, used: 1, remaining: 0 },
            },
          },
        })
      : route.continue(),
  );
  await pageA.getByRole("button", { name: "Pedir una pregunta" }).click();
  await expect(pageA.getByTestId("suggestion-text")).toHaveText(
    "¿Qué banda te gustaría ver en vivo?",
  );
  const keyword = pageA.getByRole("button", { name: /banda/ });
  await expect(keyword).toHaveAttribute("aria-expanded", "false");
  await keyword.click();
  await expect(keyword).toHaveAttribute("aria-expanded", "true");
  await expect(keyword).toContainText("banda · band");

  // Cupo agotado: el botón se apaga y, en free, se ofrece Plus.
  const cardA = pageA.getByTestId("suggestion");
  await expect(cardA).toContainText("Te quedan 0 en esta sesión");
  await expect(pageA.getByRole("button", { name: "Pedir una pregunta" })).toBeDisabled();
  await expect(cardA).toContainText("Con Plus tienes 3 por sesión.");

  await pageA.getByRole("button", { name: "Salir", exact: true }).click();
  await pageA.getByRole("dialog").getByRole("button", { name: "Sí, salir" }).click();
  await contextA.close();
  await contextB.close();
});
