import { expect, test } from "@playwright/test";
import { closeDb, createMatch, createReadyUser, db, loginContext } from "./helpers.js";

// Contrato del paso 28: perfil del amigo con el historial de sesiones, en sólo lectura.
// Los specs comparten proceso y el pool de helpers.js: el closeDb de un spec anterior lo cierra.
test.beforeAll(() => db.initialize());
test.afterAll(closeDb);

async function insertEndedSession(matchId, a, b) {
  const startedAt = new Date(Date.now() - 30 * 60 * 1000);
  const inserted = await db("tandem_sessions")
    .insert({
      match_id: matchId,
      inviter_id: a.id,
      invitee_id: b.id,
      first_language: "es",
      second_language: "en",
      started_at: startedAt,
      phase_switch_at: new Date(startedAt.getTime() + 7.5 * 60 * 1000),
      scheduled_end_at: new Date(startedAt.getTime() + 15 * 60 * 1000),
      ended_at: new Date(startedAt.getTime() + 15 * 60 * 1000),
      end_reason: "completed",
    })
    .returning("*");
  const session = inserted[0];
  await db("session_messages").insert([
    {
      session_id: session.id,
      sender_id: a.id,
      kind: "text",
      body: "¿Qué hiciste el fin de semana?",
      created_at: new Date(startedAt.getTime() + 60 * 1000),
    },
    {
      session_id: session.id,
      sender_id: b.id,
      kind: "text",
      body: "Fui a la playa con mi familia.",
      created_at: new Date(startedAt.getTime() + 120 * 1000),
    },
  ]);
}

test("historial de un amigo en sólo lectura y amigo sin sesiones", async ({ browser }) => {
  const a = await createReadyUser({ native: "es", learning: "en", displayName: "Ana Historia" });
  const b = await createReadyUser({ native: "en", learning: "es", displayName: "Bea Historia" });
  const c = await createReadyUser({ native: "en", learning: "es", displayName: "Ciro Historia" });
  await insertEndedSession(await createMatch(a, b), a, b);
  await createMatch(a, c);

  const context = await loginContext(browser, a);
  const page = await context.newPage();
  await page.goto("/amigos");
  await page.getByRole("link", { name: "Bea Historia" }).click();
  await expect(page).toHaveURL(new RegExp(`/amigos/${b.id}$`));
  await expect(page.getByRole("heading", { level: 1, name: "Bea Historia" })).toBeVisible();

  const messages = page.getByTestId("message");
  await expect(messages).toHaveCount(2);
  await expect(messages.nth(0)).toContainText("¿Qué hiciste el fin de semana?");
  await expect(messages.nth(1)).toContainText("Fui a la playa con mi familia.");
  await expect(page.getByText("15:00")).toBeVisible();
  await expect(page.getByRole("textbox")).toHaveCount(0);

  await page.goto("/amigos");
  await page.getByRole("link", { name: "Ciro Historia" }).click();
  await expect(page).toHaveURL(new RegExp(`/amigos/${c.id}$`));
  await expect(page.getByText("Todavía no practicaron juntos.")).toBeVisible();

  await context.close();
});
