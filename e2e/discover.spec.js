import { expect, test } from "@playwright/test";
import { closeDb, createReadyUser, db, loginContext } from "./helpers.js";

// Contrato del paso 19: tarjeta, like/pass y diálogo de match entre dos personas.
// Todos los usuarios de este spec tienen como único interés "nature", que ningún otro spec usa:
// así los usuarios que dejan otros specs en la base nunca aparecen en este feed.
// Los specs comparten proceso y el pool de helpers.js: el closeDb de un spec anterior lo cierra.
test.beforeAll(() => db.initialize());
test.afterAll(closeDb);

const ONLY_NATURE = { interests: ["nature"] };

// Entre candidatos con los mismos intereses ordena last_active_at: se fija para que sea determinista.
async function setLastActive(user, minutesAgo) {
  await db("users")
    .where({ id: user.id })
    .update({ last_active_at: db.raw("now() - make_interval(mins => ?)", [minutesAgo]) });
}

test("tarjeta, pass, like mutuo con diálogo de match y feed vacío", async ({ browser }) => {
  const a = await createReadyUser({
    native: "es",
    learning: "en",
    displayName: "Ana E2E",
    ...ONLY_NATURE,
  });
  const b = await createReadyUser({
    native: "en",
    learning: "es",
    displayName: "Ben E2E",
    ...ONLY_NATURE,
  });
  const c = await createReadyUser({
    native: "en",
    learning: "es",
    displayName: "Cal E2E",
    ...ONLY_NATURE,
  });
  await setLastActive(b, 1);
  await setLastActive(c, 60);

  const contextA = await loginContext(browser, a);
  const pageA = await contextA.newPage();
  await pageA.goto("/descubrir");

  // Primera tarjeta: B, con nombre, edad, nivel y el interés compartido.
  const card = pageA.getByTestId("candidate");
  await expect(card).toContainText("Ben E2E");
  await expect(card).toContainText(/Ben E2E, \d+/);
  await expect(card).toContainText("Intermedio");
  await expect(card).toContainText("Naturaleza");

  // A le da like a B (todavía no hay match) y pasa a C.
  await pageA.getByRole("button", { name: "Me gusta", exact: true }).click();
  await expect(card).toContainText("Cal E2E");
  await pageA.getByRole("button", { name: "Pasar", exact: true }).click();
  await expect(pageA.getByText(/No hay más personas por ahora/)).toBeVisible();

  // Tras recargar, C no vuelve.
  await pageA.reload();
  await expect(pageA.getByText(/No hay más personas por ahora/)).toBeVisible();
  await expect(pageA.getByText("Cal E2E")).toHaveCount(0);

  // B, en otro contexto, le da like a A: ve el diálogo de match.
  const contextB = await loginContext(browser, b);
  const pageB = await contextB.newPage();
  await pageB.goto("/descubrir");
  await expect(pageB.getByTestId("candidate")).toContainText("Ana E2E");
  await pageB.getByRole("button", { name: "Me gusta", exact: true }).click();
  const dialog = pageB.getByRole("dialog");
  await expect(dialog).toContainText("¡Nuevo match!");
  await expect(pageB.getByRole("dialog")).toHaveCount(1);

  await pageB.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);

  const low = Math.min(a.id, b.id);
  const high = Math.max(a.id, b.id);
  const matches = await db("matches").where({ user_a_id: low, user_b_id: high });
  expect(matches).toHaveLength(1);

  await contextA.close();
  await contextB.close();
});
