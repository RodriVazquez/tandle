import { expect, test } from "@playwright/test";
import { closeDb, createReadyUser, db, loginContext } from "./helpers.js";

// Contrato del paso 16: pantalla del test de nivel, resultado y repetición desde el perfil.
// Los specs comparten proceso y el pool de helpers.js: el closeDb de un spec anterior lo cierra.
test.beforeAll(() => db.initialize());
test.afterAll(closeDb);

test("hace el test de nivel, ve el resultado y lo repite desde el perfil", async ({ browser }) => {
  const user = await createReadyUser({ native: "es", learning: "en", placed: false });
  const context = await loginContext(browser, user);
  const page = await context.newPage();

  await page.goto("/descubrir");
  await expect(page).toHaveURL(/\/nivel$/);

  // La API nunca expone la respuesta: el spec la lee directo de la base.
  const questions = await db("placement_questions").where({ language: "en" }).orderBy("difficulty");
  for (const [index, question] of questions.entries()) {
    await expect(page.getByText(`Pregunta ${index + 1} de 10`)).toBeVisible();
    const correct = question.options[question.correct_index];
    await page.getByRole("radio", { name: correct, exact: true }).check();
    const button = index === questions.length - 1 ? "Ver resultado" : "Siguiente";
    await page.getByRole("button", { name: button, exact: true }).click();
  }

  await expect(page.getByText("Avanzado", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Ir a Descubrir", exact: true }).click();
  await expect(page).toHaveURL(/\/descubrir$/);
  const row = await db("users").where({ id: user.id }).first();
  expect(row.level).toBe("advanced");
  expect(row.placement_completed_at).not.toBeNull();

  await page.goto("/perfil");
  await page.getByRole("link", { name: "Repetir test de nivel", exact: true }).click();
  await expect(page).toHaveURL(/\/nivel$/);
  await expect(page.getByText("Pregunta 1 de 10")).toBeVisible();
  await context.close();
});
