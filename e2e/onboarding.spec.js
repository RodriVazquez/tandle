import { expect, test } from "@playwright/test";
import { closeDb, createReadyUser, db, loginContext } from "./helpers.js";

// Contrato del paso 11: asistente de onboarding de 4 pasos, usable a 375px.
// Los specs comparten proceso y el pool de helpers.js: el closeDb de un spec anterior lo cierra.
test.beforeAll(() => db.initialize());
test.afterAll(closeDb);

async function expectMobileLayout(page) {
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  const overflow = await page.evaluate(() => {
    const root = document.documentElement;
    return root.scrollWidth - root.clientWidth;
  });
  expect(overflow).toBe(0);
}

test("completa el onboarding y llega al test de nivel", async ({ browser }) => {
  const user = await createReadyUser({ onboarded: false, placed: false, interests: [] });
  const context = await loginContext(browser, user, { viewport: { width: 375, height: 812 } });
  const page = await context.newPage();
  const next = page.getByRole("button", { name: "Siguiente", exact: true });

  await page.goto("/descubrir");
  await expect(page).toHaveURL(/\/bienvenida$/);

  await expectMobileLayout(page);
  await page.getByLabel("Mi idioma nativo").selectOption("es");
  await page.getByLabel("Quiero aprender").selectOption("en");
  await next.click();

  await expectMobileLayout(page);
  await page.getByRole("button", { name: "Música" }).click();
  await page.getByRole("button", { name: "Viajes" }).click();
  await expect(next).toBeDisabled();
  await expect(page.getByText("Elige entre 3 y 8 intereses")).toBeVisible();
  await page.getByRole("button", { name: "Cocina" }).click();
  await expect(next).toBeEnabled();
  await next.click();

  await expectMobileLayout(page);
  const fox = page.getByRole("radio", { name: "Zeli" });
  // createReadyUser ya trae "fox" (Zeli): se elige otro (Ode) antes para que el clic en Zeli cuente.
  await page.getByText("Ode", { exact: true }).click();
  await expect(fox).not.toBeChecked();
  await page.getByText("Zeli", { exact: true }).click();
  await expect(fox).toBeChecked();

  // Volver un paso conserva lo elegido.
  await page.getByRole("button", { name: "Atrás", exact: true }).click();
  await expect(page.getByRole("button", { name: "Cocina" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await next.click();
  await expect(fox).toBeChecked();
  await next.click();

  await expectMobileLayout(page);
  await page.getByLabel("Sobre mí (opcional)").fill("Me gusta viajar.");
  await page.getByRole("button", { name: "Terminar", exact: true }).click();

  await expect(page).toHaveURL(/\/nivel$/);
  const row = await db("users").where({ id: user.id }).first();
  expect(row.onboarding_completed_at).not.toBeNull();
  expect(row.avatar_preset).toBe("fox");
  await context.close();
});
