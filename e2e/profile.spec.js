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

test("perfil: subir, cambiar y quitar la foto desde el lápiz de la tarjeta", async ({
  browser,
}) => {
  const user = await createReadyUser({ displayName: "Foto E2E" });
  const context = await loginContext(browser, user);
  const page = await context.newPage();
  await page.goto("/perfil");

  const menuButton = page.getByRole("button", { name: "Editar perfil o foto" });
  const png = {
    name: "foto.png",
    mimeType: "image/png",
    buffer: Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      Buffer.alloc(64, 1),
    ]),
  };
  const photoOf = async () => (await db("users").where({ id: user.id }).first()).avatar_path;

  await menuButton.click();
  await expect(page.getByRole("menuitem", { name: "Quitar foto" })).toHaveCount(0);
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("menuitem", { name: "Subir foto" }).click();
  await (await chooser).setFiles(png);
  await expect.poll(photoOf).not.toBeNull();

  await menuButton.click();
  await page.getByRole("menuitem", { name: "Quitar foto" }).click();
  await expect.poll(photoOf).toBeNull();
  const row = await db("users").where({ id: user.id }).first();
  expect(row.avatar_preset).toBe("zeli");
  await context.close();
});
