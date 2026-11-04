import { expect, test } from "@playwright/test";
import { closeDb, createReadyUser, db } from "./helpers.js";

// Contrato del paso 7: la guarda del SPA lleva a cada persona a la pantalla que le toca.
// Los specs comparten proceso y el pool de helpers.js: el closeDb de un spec anterior lo cierra.
test.beforeAll(() => db.initialize());
test.afterAll(closeDb);

async function loginThroughUi(page, user) {
  await page.goto("/entrar");
  await page.getByLabel("Correo electrónico").fill(user.email);
  await page.getByLabel("Contraseña").fill(user.password);
  await page.getByRole("button", { name: "Iniciar sesión", exact: true }).click();
}

test("un visitante anónimo en /descubrir va a /entrar con next", async ({ page }) => {
  await page.goto("/descubrir");
  await expect(page).toHaveURL(/\/entrar\?next=%2Fdescubrir$/);
});

test("un usuario listo entra y ve la navegación principal", async ({ page }) => {
  const user = await createReadyUser();
  await loginThroughUi(page, user);
  await expect(page).toHaveURL(/\/descubrir$/);
  await expect(page.getByRole("navigation", { name: "Navegación principal" })).toBeVisible();
});

test("un usuario sin onboarding va a /bienvenida", async ({ page }) => {
  const user = await createReadyUser({ onboarded: false, placed: false });
  await loginThroughUi(page, user);
  await expect(page).toHaveURL(/\/bienvenida$/);
});

test("un usuario sin verificar va a /verifica-tu-email", async ({ page }) => {
  const user = await createReadyUser({ verified: false, onboarded: false, placed: false });
  await loginThroughUi(page, user);
  await expect(page).toHaveURL(/\/verifica-tu-email$/);
});

test("sin el test de nivel, cualquier pantalla de la app lleva a /nivel", async ({ page }) => {
  const user = await createReadyUser({ placed: false });
  await loginThroughUi(page, user);
  await expect(page).toHaveURL(/\/nivel$/);
  for (const path of ["/amigos", "/practicar", "/practicar/tarjetas", "/perfil"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/nivel$/);
  }
});

test("en escritorio, durante el primer test se ve la barra pero no navega", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const user = await createReadyUser({ placed: false });
  await loginThroughUi(page, user);
  await expect(page).toHaveURL(/\/nivel$/);
  const bar = page.getByRole("navigation", { name: "Navegación principal" });
  await expect(bar).toBeVisible();
  await expect(bar.getByRole("link")).toHaveCount(0);
  await expect(page.getByText("Termina el test de nivel para seguir")).toBeVisible();
});
