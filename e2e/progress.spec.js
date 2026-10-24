import { expect, test } from "@playwright/test";
import { closeDb, createReadyUser, db, loginContext } from "./helpers.js";

// Contrato del paso 53: racha en la barra, racha y logros en el perfil y aviso de logro.
// Los specs comparten proceso y el pool de helpers.js: el closeDb de un spec anterior lo cierra.
test.beforeAll(() => db.initialize());
test.afterAll(closeDb);

const TZ = "America/Argentina/Buenos_Aires";
const DAY_MS = 24 * 60 * 60 * 1000;

// Día local "YYYY-MM-DD" de hace `n` días en la zona del usuario.
function localDayAgo(n) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(
    new Date(Date.now() - n * DAY_MS),
  );
}

test("racha de 3 días en la barra y en el perfil, con los 8 logros", async ({ browser }) => {
  const user = await createReadyUser({ timezone: TZ, displayName: "Rocío Racha" });
  await db("activity_days").insert(
    [0, 1, 2].map((n) => ({ user_id: user.id, day: localDayAgo(n), reason: "flashcards" })),
  );
  await db("user_achievements").insert({ user_id: user.id, achievement_key: "streak_3" });

  const context = await loginContext(browser, user);
  const page = await context.newPage();
  await page.goto("/perfil");

  await expect(page.getByTestId("streak")).toContainText("3");
  const current = page.getByTestId("current-streak");
  await expect(current).toContainText("Racha actual");
  await expect(current).toContainText("3");
  await expect(page.getByTestId("best-streak")).toContainText("Mejor racha");

  await expect(page.locator("h1")).toHaveCount(1);
  const list = page.getByRole("list", { name: "Logros" });
  await expect(list.getByRole("listitem")).toHaveCount(8);
  await expect(list.locator('[data-status="unlocked"]')).toHaveCount(1);
  const locked = list.locator('[data-status="locked"]');
  await expect(locked).toHaveCount(7);
  for (const item of await locked.all()) {
    await expect(item).toContainText("Bloqueado");
  }
  await expect(page.getByTestId("achievement-streak_3")).not.toContainText("Bloqueado");
  await context.close();
});

test("completar el test de nivel muestra el aviso de logro en /nivel", async ({ browser }) => {
  const user = await createReadyUser({ native: "es", learning: "en", placed: false });
  const context = await loginContext(browser, user);
  const page = await context.newPage();
  await page.goto("/nivel");

  const questions = await db("placement_questions").where({ language: "en" }).orderBy("difficulty");
  for (const [index, question] of questions.entries()) {
    await expect(page.getByText(`Pregunta ${index + 1} de 10`)).toBeVisible();
    await page.getByRole("radio", { name: question.options[0], exact: true }).check();
    const button = index === questions.length - 1 ? "Ver resultado" : "Siguiente";
    await page.getByRole("button", { name: button, exact: true }).click();
  }

  const toast = page.getByRole("status").filter({ hasText: "¡Logro desbloqueado" });
  await expect(toast).toHaveText(/¡Logro desbloqueado: Nivel definido!/);
  await expect(page).toHaveURL(/\/nivel$/);
  await context.close();
});
