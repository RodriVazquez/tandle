import { expect, test } from "@playwright/test";
import { BASE_URL, closeDb, createReadyUser, db, loginContext } from "./helpers.js";

// Contrato del paso 44: panel de administración (reportes, búsqueda parcial y eliminar cuentas) y
// borrado de cuenta desde el perfil.
// Los specs comparten proceso y el pool de helpers.js: el closeDb de un spec anterior lo cierra.
test.beforeAll(() => db.initialize());
test.afterAll(closeDb);

test("un admin suspende a un reportado desde el panel", async ({ browser }) => {
  const admin = await createReadyUser({ role: "admin", displayName: "Ada Admin" });
  const reporter = await createReadyUser({ displayName: "Rita Reporta" });
  const reported = await createReadyUser({
    native: "en",
    learning: "es",
    displayName: "Raúl Reportado",
  });
  const inserted = await db("reports")
    .insert({ reporter_id: reporter.id, reported_id: reported.id, reason: "harassment" })
    .returning("id");
  const reportId = inserted[0].id;
  await db("users").where({ id: reported.id }).update({ status: "hidden" });

  const context = await loginContext(browser, admin);
  const page = await context.newPage();
  await page.goto("/admin");
  await expect(page.getByRole("heading", { level: 1, name: "Administración" })).toBeVisible();
  const row = page.getByTestId(`admin-report-${reportId}`);
  await expect(row).toContainText("Raúl Reportado");
  await expect(row).toContainText("Acoso");

  await row.getByRole("button", { name: "Revisar" }).click();
  const detail = page.getByTestId("admin-report-detail");
  await expect(detail.getByRole("heading", { name: "Raúl Reportado" })).toBeVisible();
  await detail.getByRole("button", { name: "Suspender" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Suspender" }).click();

  await expect(row).toHaveCount(0);
  await expect
    .poll(async () => (await db("users").where({ id: reported.id }).first()).status)
    .toBe("suspended");
  await context.close();
});

test("un admin busca por parte del nombre y elimina una cuenta desde el panel", async ({
  browser,
}) => {
  const tag = `Busq${Date.now()}`;
  const admin = await createReadyUser({ role: "admin", displayName: "Ada Admin" });
  const first = await createReadyUser({ displayName: `Rodri ${tag} Uno` });
  const second = await createReadyUser({ displayName: `Rodri ${tag} Dos` });

  const context = await loginContext(browser, admin);
  const page = await context.newPage();
  await page.goto("/admin");
  const panel = page.getByTestId("admin-delete-accounts");
  await panel.getByLabel("Nombre o email (o una parte)").fill(tag.toLowerCase());
  await panel.getByRole("button", { name: "Buscar" }).click();
  await expect(panel.getByText("Cuentas encontradas: 2")).toBeVisible();
  const row = panel.getByRole("listitem").filter({ hasText: `Rodri ${tag} Uno` });
  await row.getByRole("button", { name: "Eliminar" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Eliminar" }).click();

  await expect(panel.getByText(`Se eliminó la cuenta de Rodri ${tag} Uno.`)).toBeVisible();
  await expect(panel.getByText("Cuentas encontradas: 1")).toBeVisible();
  await expect(panel.getByRole("listitem")).toContainText(`Rodri ${tag} Dos`);
  await expect
    .poll(async () => (await db("users").where({ id: first.id }).first()).status)
    .toBe("deleted");
  expect((await db("users").where({ id: second.id }).first()).status).toBe("active");
  await context.close();
});

test("una consulta de Contacto se guarda y el admin la busca y la marca como respondida", async ({
  browser,
}) => {
  const tag = `Consulta${Date.now()}`;
  const visitor = await browser.newContext();
  const form = await visitor.newPage();
  await form.goto("/contacto");
  await form.getByLabel("Nombre").fill("Vera Visita");
  await form.getByLabel("Email").fill("vera@example.test");
  await form.getByLabel("Motivo").fill(`Pregunta ${tag}`);
  await form.getByLabel("Mensaje").fill("¿Van a sumar francés?");
  await form.getByRole("button", { name: "Enviar mensaje" }).click();
  await expect(form.getByText("¡Gracias! Recibimos tu mensaje")).toBeVisible();
  await visitor.close();

  const admin = await createReadyUser({ role: "admin", displayName: "Ada Admin" });
  const context = await loginContext(browser, admin);
  const page = await context.newPage();
  await page.goto("/admin");
  const panel = page.getByTestId("admin-contacts");
  await panel.getByLabel("Buscar por nombre, email, motivo o mensaje").fill(tag);
  await panel.getByRole("button", { name: "Buscar" }).click();
  const item = panel.getByRole("listitem").filter({ hasText: tag });
  await expect(item).toContainText("Vera Visita");
  await expect(item).toContainText("¿Van a sumar francés?");
  await expect(item.getByRole("link", { name: "Responder por mail" })).toHaveAttribute(
    "href",
    `mailto:vera@example.test?subject=${encodeURIComponent(`Re: Pregunta ${tag}`)}`,
  );
  await item.getByRole("button", { name: "Marcar como respondido" }).click();
  await expect(item).toHaveCount(0);
  await panel.getByRole("button", { name: "Respondidos" }).click();
  const answered = panel.getByRole("listitem").filter({ hasText: tag });
  await expect(answered).toHaveAttribute("data-status", "answered");
  await expect(answered).toContainText("Respondido por Ada Admin");
  await context.close();
});

test("un usuario común que abre /admin vuelve a /descubrir", async ({ browser }) => {
  const user = await createReadyUser();
  const context = await loginContext(browser, user);
  const page = await context.newPage();
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/descubrir$/);
  await context.close();
});

test("borrar la cuenta desde el perfil impide volver a entrar", async ({ browser }) => {
  const user = await createReadyUser({ displayName: "Se Va" });
  const context = await loginContext(browser, user);
  const page = await context.newPage();
  await page.goto("/perfil");
  await page.getByRole("button", { name: "Eliminar cuenta" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Contraseña").fill(user.password);
  await dialog.getByRole("button", { name: "Eliminar definitivamente" }).click();
  await expect(page).toHaveURL(`${BASE_URL}/`);
  await context.close();

  await expect(loginContext(browser, user)).rejects.toThrow();
  expect((await db("users").where({ id: user.id }).first()).status).toBe("deleted");
});
