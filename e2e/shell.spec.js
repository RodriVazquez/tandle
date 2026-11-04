import { expect, test } from "@playwright/test";

// Contrato del paso 2: landing publica, tema sin parpadeo, idioma y layout movil.
test("el HTML inicial aplica el tema antes del body", async ({ request }) => {
  const res = await request.get("/");
  expect(res.status()).toBe(200);
  const html = await res.text();
  const themeScript = html.indexOf("tandle.theme");
  expect(themeScript).toBeGreaterThan(-1);
  expect(themeScript).toBeLessThan(html.indexOf("<body"));
});

test.describe("con el sistema en modo oscuro", () => {
  test.use({ colorScheme: "dark" });

  test("sin preferencia guardada aplica data-theme dark", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  });

  test("la preferencia guardada light gana sobre el sistema", async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("tandle.theme", "light");
    });
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  });
});

test.describe("con el navegador en ingles", () => {
  test.use({ locale: "en-US" });

  test("muestra la landing en ingles", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    const register = page.getByRole("link", { name: "Create account", exact: true }).first();
    await expect(register).toBeVisible();
  });
});

test("a 375px no hay scroll horizontal y los CTA miden 44px", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  const overflow = await page.evaluate(() => {
    const root = document.documentElement;
    return root.scrollWidth - root.clientWidth;
  });
  expect(overflow).toBe(0);
  // En celular, dentro del contenido principal "Crear cuenta" está en el inicio y el cierre, e
  // "Iniciar sesión" debajo del botón del inicio (los del encabezado quedan dentro del menú, cerrado,
  // y los del pie de página son links de texto, fuera de <main>).
  const main = page.getByRole("main");
  const links = [
    ...(await main.getByRole("link", { name: "Crear cuenta", exact: true }).all()),
    ...(await main.getByRole("link", { name: "Iniciar sesión", exact: true }).all()),
  ];
  expect(links).toHaveLength(3);
  for (const link of links) {
    const box = await link.boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
  }
});

test("en escritorio el contenido principal mide 480px o menos", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  // La portada usa todo el ancho en escritorio (texto + personajes, como la landing); el resto
  // de las pantallas mantiene la columna de 480px.
  await page.goto("/entrar");
  const box = await page.locator("main").boundingBox();
  expect(box?.width ?? 9999).toBeLessThanOrEqual(480);
});

test("en escritorio la portada muestra el texto a la izquierda y los ocho personajes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  const title = await page.getByRole("heading", { level: 1 }).boundingBox();
  const cast = page.locator("#inicio img:visible");
  await expect(cast).toHaveCount(8);
  const first = await cast.first().boundingBox();
  expect(title?.x ?? 9999).toBeLessThan(first?.x ?? 0);
  const overflow = await page.evaluate(() => {
    const root = document.documentElement;
    return root.scrollWidth - root.clientWidth;
  });
  expect(overflow).toBe(0);
});
