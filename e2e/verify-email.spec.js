import { expect, test } from "@playwright/test";
import { closeDb, db, latestMailToken, uniqueEmail } from "./helpers.js";

// Contrato del paso 8: registro 18+, reenvío del mail y enlace de verificación de un solo uso.
// Los specs comparten proceso y el pool de helpers.js: el closeDb de un spec anterior lo cierra.
test.beforeAll(() => db.initialize());
test.afterAll(closeDb);

function yearsAgo(years) {
  const date = new Date();
  date.setUTCFullYear(date.getUTCFullYear() - years);
  return date.toISOString().slice(0, 10);
}

async function fillRegister(page, { email, birthDate }) {
  await page.goto("/registro");
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña").fill("password-123");
  await page.getByLabel("Nombre visible").fill("Persona E2E");
  await page.getByLabel("Fecha de nacimiento").fill(birthDate);
  await page.getByRole("button", { name: "Crear cuenta", exact: true }).click();
}

test("una persona menor de 18 no puede registrarse", async ({ page }) => {
  await fillRegister(page, { email: uniqueEmail("menor"), birthDate: yearsAgo(17) });
  await expect(page.getByText("Tienes que ser mayor de 18 años")).toBeVisible();
  await expect(page).toHaveURL(/\/registro$/);
});

test("registro, reenvío y verificación con enlace de un solo uso", async ({ page }) => {
  const email = uniqueEmail("registro");
  await fillRegister(page, { email, birthDate: "1995-05-05" });
  await expect(page).toHaveURL(/\/verifica-tu-email$/);

  const firstToken = latestMailToken(email);
  expect(firstToken).not.toBeNull();
  await page.getByRole("button", { name: "Reenviar", exact: true }).click();
  await expect(page.getByText("Te enviamos un mail nuevo")).toBeVisible();
  const token = latestMailToken(email);
  expect(token).not.toBe(firstToken);

  await page.goto(`/verificar?token=${token}`);
  await expect(page).toHaveURL(/\/bienvenida$/);
  const user = await db("users").where({ email }).first();
  expect(user.email_verified_at).not.toBeNull();

  await page.goto(`/verificar?token=${token}`);
  await expect(page.getByText("El enlace no es válido o venció")).toBeVisible();
});
