import { expect, test } from "@playwright/test";
import { closeDb, createMatch, createReadyUser, db, loginContext } from "./helpers.js";

// Contrato del paso 24: invitar desde Amigos, responder en un diálogo y entrar a la sesión.
// Hasta el paso 27 /sesion/<id> muestra "Página no encontrada": el spec sólo verifica la URL.
// Los specs comparten proceso y el pool de helpers.js: el closeDb de un spec anterior lo cierra.
test.beforeAll(() => db.initialize());
test.afterAll(closeDb);

test("invitar, rechazar, volver a invitar y aceptar", async ({ browser }) => {
  const a = await createReadyUser({ native: "es", learning: "en", displayName: "Ana Invita" });
  const b = await createReadyUser({ native: "en", learning: "es", displayName: "Beto Invitado" });
  await createMatch(a, b);

  const contextA = await loginContext(browser, a);
  const pageA = await contextA.newPage();
  await pageA.goto("/amigos");
  const contextB = await loginContext(browser, b);
  const pageB = await contextB.newPage();
  await pageB.goto("/amigos");

  const rowB = pageA.getByTestId(`friend-${b.id}`);
  const inviteButton = rowB.getByRole("button", { name: "Invitar a practicar" });
  await expect(pageA.getByTestId(`status-${b.id}`)).toHaveAttribute("data-status", "available");
  await expect(inviteButton).toBeEnabled();

  // B ocupado: no se lo puede invitar.
  const busySwitch = pageB.getByRole("switch", { name: "No disponible" });
  await busySwitch.click();
  await expect(inviteButton).toBeDisabled();
  await busySwitch.click();
  await expect(inviteButton).toBeEnabled();

  // A invita y B rechaza.
  await inviteButton.click();
  await expect(rowB.getByText("Esperando respuesta…")).toBeVisible();
  const dialogB = pageB.getByRole("dialog", { name: "Ana Invita te invita a practicar" });
  await expect(dialogB).toBeVisible();
  await expect(dialogB.getByRole("button", { name: "Aceptar" })).toBeVisible();
  await dialogB.getByRole("button", { name: "Rechazar" }).click();
  await expect(dialogB).toHaveCount(0);
  await expect(rowB.getByText("Tu invitación fue rechazada")).toBeVisible();

  // A invita otra vez y B acepta: los dos van a la sesión.
  await inviteButton.click();
  await expect(dialogB).toBeVisible();
  await dialogB.getByRole("button", { name: "Aceptar" }).click();
  await expect(pageA).toHaveURL(/\/sesion\/\d+$/);
  await expect(pageB).toHaveURL(/\/sesion\/\d+$/);
  expect(new URL(pageA.url()).pathname).toBe(new URL(pageB.url()).pathname);

  await contextA.close();
  await contextB.close();
});
