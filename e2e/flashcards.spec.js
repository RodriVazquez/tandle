import { expect, test } from "@playwright/test";
import { closeDb, createReadyUser, db, loginContext } from "./helpers.js";

// Contrato del paso 46: pestaña Practicar y repaso de tarjetas.
// Los specs comparten proceso y el pool de helpers.js: el closeDb de un spec anterior lo cierra.
test.beforeAll(() => db.initialize());
test.afterAll(closeDb);

test("un usuario nuevo repasa sus 10 tarjetas del día", async ({ browser }) => {
  const user = await createReadyUser({ native: "es", learning: "en" });
  const context = await loginContext(browser, user);
  const page = await context.newPage();

  await page.goto("/practicar");
  await expect(page.getByRole("heading", { level: 1, name: "Practicar" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Tarjetas" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Tutor IA" })).toBeVisible();
  await expect(page.getByText("10 para repasar hoy")).toBeVisible();

  await page.getByRole("link", { name: /Tarjetas/ }).click();
  await expect(page).toHaveURL(/\/practicar\/tarjetas$/);

  // La palabra mostrada es de una tarjeta del idioma que aprende.
  const word = (await page.getByTestId("flashcard-word").textContent()).trim();
  const cards = await db("flashcards").where({ word });
  expect(cards.length).toBeGreaterThan(0);
  expect(cards.every((card) => card.language === "en")).toBe(true);

  await page.getByRole("button", { name: "Mostrar respuesta" }).click();
  await expect(page.getByTestId("flashcard-translation")).toHaveText(cards[0].translation);
  for (const name of ["Fácil", "Intermedio", "Difícil"]) {
    await expect(page.getByRole("button", { name, exact: true })).toBeVisible();
  }

  for (let i = 1; i <= 10; i += 1) {
    if (i > 1) {
      await expect(page.getByText(`Tarjeta ${i} de 10`)).toBeVisible();
      await page.getByRole("button", { name: "Mostrar respuesta" }).click();
    }
    await page.getByRole("button", { name: "Intermedio", exact: true }).click();
  }
  await expect(page.getByText("¡Listo por hoy! Vuelve mañana.")).toBeVisible();
  expect(await db("flashcard_reviews").where({ user_id: user.id })).toHaveLength(10);
  await context.close();
});

// Lector de voz: el navegador se reemplaza por uno falso que anota lo que lee, así el test no
// depende de las voces instaladas en la máquina.
const FAKE_SPEECH = ({ voices }) => {
  window.__spoken = [];
  const synth = {
    getVoices: () => voices,
    speak: (utterance) =>
      window.__spoken.push({
        text: utterance.text,
        lang: utterance.lang,
        voice: utterance.voice?.name,
      }),
    cancel: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  Object.defineProperty(window, "speechSynthesis", { configurable: true, value: synth });
  window.SpeechSynthesisUtterance = class {
    constructor(text) {
      this.text = text;
    }
  };
};

const NO_SPEECH = () => {
  delete Window.prototype.speechSynthesis;
  delete window.speechSynthesis;
  delete window.SpeechSynthesisUtterance;
};

async function openFlashcards(browser, initScript, arg) {
  const user = await createReadyUser({ native: "es", learning: "en" });
  const context = await loginContext(browser, user);
  await context.addInitScript(initScript, arg);
  const page = await context.newPage();
  await page.goto("/practicar/tarjetas");
  await expect(page.getByTestId("flashcard-word")).toBeVisible();
  return { context, page };
}

test("el botón de parlante lee la palabra con una voz del idioma de la tarjeta", async ({
  browser,
}) => {
  const voices = [
    { lang: "es-ES", name: "Voz ES" },
    { lang: "en-US", name: "Voz EN" },
  ];
  const { context, page } = await openFlashcards(browser, FAKE_SPEECH, { voices });
  const word = (await page.getByTestId("flashcard-word").textContent()).trim();

  await page.getByRole("button", { name: `Escuchar «${word}»` }).click();
  expect(await page.evaluate(() => window.__spoken)).toEqual([
    { text: word, lang: "en", voice: "Voz EN" },
  ]);
  // Escuchar no cambia el flujo de la tarjeta.
  await page.getByRole("button", { name: "Mostrar respuesta" }).click();
  await expect(page.getByTestId("flashcard-translation")).not.toBeEmpty();
  await context.close();
});

test("sin lector de voz, o sin voz del idioma, el botón de parlante no aparece", async ({
  browser,
}) => {
  const noApi = await openFlashcards(browser, NO_SPEECH);
  await expect(noApi.page.getByTestId("speak-button")).toHaveCount(0);
  await noApi.context.close();

  const onlySpanish = await openFlashcards(browser, FAKE_SPEECH, {
    voices: [{ lang: "es-AR", name: "Voz ES" }],
  });
  await expect(onlySpanish.page.getByTestId("speak-button")).toHaveCount(0);
  await onlySpanish.context.close();
});
