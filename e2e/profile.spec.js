import { expect, test } from "@playwright/test";
import { closeDb, createReadyUser, db, loginContext } from "./helpers.js";

// Contrato del paso 12: perfil con tema e idioma persistidos y cierre de sesión.
// Los specs comparten proceso y el pool de helpers.js: el closeDb de un spec anterior lo cierra.
test.beforeAll(() => db.initialize());
test.afterAll(closeDb);

test("perfil: navegación, tema, idioma y cierre de sesión", async ({ browser }) => {
  const user = await createReadyUser();
  const context = await loginContext(browser, user);
  const page = await context.newPage();
  await page.goto("/perfil");
  await expect(page.getByRole("heading", { level: 1, name: "Perfil" })).toBeVisible();

  const nav = page.getByRole("navigation", { name: "Navegación principal" });
  for (const name of ["Descubrir", "Amigos", "Practicar", "Perfil"]) {
    const box = await nav.getByRole("link", { name, exact: true }).boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
  }
  await expect(nav.getByRole("link")).toHaveCount(4);

  await page.getByRole("radiogroup", { name: "Tema" }).getByText("Oscuro", { exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect
    .poll(async () => (await db("users").where({ id: user.id }).first()).theme)
    .toBe("dark");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  await page.getByLabel("Idioma de la interfaz").selectOption("en");
  for (const name of ["Discover", "Friends", "Practice", "Profile"]) {
    await expect(
      page.getByRole("navigation").getByRole("link", { name, exact: true }),
    ).toBeVisible();
  }
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect
    .poll(async () => (await db("users").where({ id: user.id }).first()).ui_language)
    .toBe("en");

  await page.getByRole("button", { name: "Log out", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  const me = await page.request.get("/api/auth/me");
  expect(me.status()).toBe(401);
  await context.close();
});
