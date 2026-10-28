import { expect, test } from "@playwright/test";
import { closeDb, createReadyUser, db, loginContext } from "./helpers.js";

// Contrato del paso 56: pantalla del tutor IA. El servidor E2E corre con ANTHROPIC_API_KEY=""
// (playwright.config.js): ningún spec llama a la API real.
// Los specs comparten proceso y el pool de helpers.js: el closeDb de un spec anterior lo cierra.
test.beforeAll(() => db.initialize());
test.afterAll(closeDb);

const TZ = "America/Argentina/Buenos_Aires";

const localToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());

test("sesiones del día, tutor no disponible y vuelta mañana", async ({ browser }) => {
  const user = await createReadyUser({ timezone: TZ, displayName: "Tomás Tutor" });
  const context = await loginContext(browser, user);
  const page = await context.newPage();

  await page.goto("/practicar");
  await page.getByRole("link", { name: /Tutor IA/ }).click();
  await expect(page).toHaveURL(/\/practicar\/tutor$/);

  // Accesibilidad propia de la pantalla.
  await expect(page.getByRole("heading", { level: 1, name: "Tutor IA" })).toBeVisible();
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.locator("main")).toHaveCount(1);
  await expect(page.getByLabel("Tu mensaje")).toHaveAccessibleName("Tu mensaje");

  await expect(page.getByText("Sesiones de hoy: 2 de 2")).toBeVisible();
  await page.getByRole("button", { name: "Empezar", exact: true }).click();
  await expect(page.getByRole("alert")).toHaveText("El tutor no está disponible");

  // Con las 2 sesiones del día local usadas, no se puede empezar otra.
  await db("ai_sessions").insert([
    { user_id: user.id, local_day: localToday() },
    { user_id: user.id, local_day: localToday() },
  ]);
  await page.reload();
  await expect(page.getByText("Sesiones de hoy: 0 de 2")).toBeVisible();
  await expect(page.getByTestId("tutor-come-back")).toHaveText(/Vuelve mañana a las \d\d:\d\d/);
  await expect(page.getByRole("button", { name: "Empezar", exact: true })).toHaveCount(0);
  await context.close();
});
