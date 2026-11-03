import { expect, test } from "@playwright/test";
import { closeDb, createReadyUser, db, latestMailToken, loginContext } from "./helpers.js";

// Contrato del paso 9: recuperación sin revelar cuentas y enlace de reset de un solo uso.
// Los specs comparten proceso y el pool de helpers.js: el closeDb de un spec anterior lo cierra.
test.beforeAll(() => db.initialize());
test.afterAll(closeDb);

const SENT = "Si el email existe, te enviamos un enlace";
const INVALID = "El enlace no es válido o venció";

async function requestLink(page, email) {
  await page.goto("/olvide");
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByRole("button", { name: "Enviar enlace", exact: true }).click();
  await expect(page.getByText(SENT)).toBeVisible();
}

async function saveNewPassword(page, token, password) {
  await page.goto(`/restablecer?token=${token}`);
  await page.getByLabel("Nueva contraseña").fill(password);
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
}

test("recupera la contraseña y el enlace no sirve dos veces", async ({ page, browser }) => {
  const user = await createReadyUser();
  await requestLink(page, user.email);
  await requestLink(page, "nadie@example.test");

  const token = latestMailToken(user.email);
  expect(token).not.toBeNull();
  await saveNewPassword(page, token, "nueva-clave-456");
  await expect(page).toHaveURL(/\/entrar$/);
  await expect(page.getByText("Tu contraseña se actualizó")).toBeVisible();

  const context = await loginContext(browser, { ...user, password: "nueva-clave-456" });
  await context.close();

  await saveNewPassword(page, token, "otra-clave-789");
  await expect(page.getByText(INVALID)).toBeVisible();
});
