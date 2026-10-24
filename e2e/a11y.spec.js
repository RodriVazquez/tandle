import { expect, test } from "@playwright/test";
import { closeDb, createReadyUser, db, loginContext } from "./helpers.js";

// Contrato del paso 49: propiedades de accesibilidad de las rutas principales.
// Los specs comparten proceso y el pool de helpers.js: el closeDb de un spec anterior lo cierra.
test.beforeAll(() => db.initialize());
test.afterAll(closeDb);

const PUBLIC_ROUTES = ["/", "/entrar", "/registro"];
const APP_ROUTES = ["/descubrir", "/amigos", "/practicar", "/perfil"];
const MAX_TABS = 60;

// Un h1, un main, lang en <html> y nombre accesible en cada campo visible.
async function checkStructure(page, path) {
  await page.goto(path);
  await expect(page.locator("h1"), path).toHaveCount(1);
  await expect(page.locator("main"), path).toHaveCount(1);
  expect(["es", "en"], path).toContain(await page.locator("html").getAttribute("lang"));
  const fields = page.locator("input, select, textarea");
  for (const field of await fields.all()) {
    if (await field.isVisible()) {
      await expect(field, `${path}: campo sin nombre accesible`).toHaveAccessibleName(/.+/);
    }
  }
}

test("rutas públicas: estructura y campos con nombre", async ({ page }) => {
  for (const path of PUBLIC_ROUTES) {
    await checkStructure(page, path);
  }
});

test("rutas con barra inferior: estructura y foco visible en la navegación", async ({
  browser,
}) => {
  const user = await createReadyUser({ displayName: "Ana Accesible" });
  const context = await loginContext(browser, user);
  const page = await context.newPage();

  for (const path of APP_ROUTES) {
    await checkStructure(page, path);

    const firstLink = page.getByRole("navigation").getByRole("link").first();
    await expect(firstLink, path).toBeVisible();
    let focused = false;
    for (let i = 0; i < MAX_TABS && !focused; i += 1) {
      await page.keyboard.press("Tab");
      focused = await firstLink.evaluate((el) => el === document.activeElement);
    }
    expect(focused, `${path}: el teclado no llega al primer link de la navegación`).toBe(true);
    const outline = await firstLink.evaluate((el) => getComputedStyle(el).outlineStyle);
    expect(outline, path).not.toBe("none");
  }
  await context.close();
});
