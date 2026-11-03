import { expect, test } from "@playwright/test";
import { closeDb, createMatch, createReadyUser, db, loginContext } from "./helpers.js";

// Contrato del paso 40: menú de seguridad en el perfil del amigo y en la sesión.
// Los specs comparten proceso y el pool de helpers.js: el closeDb de un spec anterior lo cierra.
test.beforeAll(() => db.initialize());
test.afterAll(closeDb);

async function openOptions(page) {
  await page.getByRole("button", { name: "Opciones", exact: true }).click();
}

test("bloquear, reportar y dejar de ser amigos desde el perfil", async ({ browser }) => {
  const a = await createReadyUser({ native: "es", learning: "en", displayName: "Ana Segura" });
  const b = await createReadyUser({ native: "en", learning: "es", displayName: "Bloqueado B" });
  const c = await createReadyUser({ native: "en", learning: "es", displayName: "Reportado C" });
  const d = await createReadyUser({ native: "en", learning: "es", displayName: "Examigo D" });
  for (const friend of [b, c, d]) {
    await createMatch(a, friend);
  }

  const contextA = await loginContext(browser, a);
  const pageA = await contextA.newPage();
  const contextB = await loginContext(browser, b);
  const pageB = await contextB.newPage();
  await pageB.goto("/amigos");
  await expect(pageB.getByTestId(`friend-${a.id}`)).toBeVisible();

  // A bloquea a B: vuelve a /amigos sin B, y B deja de ver a A sin recargar.
  await pageA.goto(`/amigos/${b.id}`);
  await openOptions(pageA);
  await pageA.getByRole("menuitem", { name: "Bloquear" }).click();
  await pageA.getByRole("dialog").getByRole("button", { name: "Bloquear" }).click();
  await expect(pageA).toHaveURL(/\/amigos$/);
  await expect(pageA.getByTestId(`friend-${b.id}`)).toHaveCount(0);
  await expect(pageB.getByTestId(`friend-${a.id}`)).toHaveCount(0);

  // A reporta a C por spam: agradecimiento y C queda oculto.
  await pageA.goto(`/amigos/${c.id}`);
  await openOptions(pageA);
  await pageA.getByRole("menuitem", { name: "Reportar" }).click();
  const report = pageA.getByRole("dialog");
  await report.getByRole("radio", { name: "Spam" }).check();
  await report.getByLabel("Detalles (opcional)").fill("Me manda publicidad.");
  await report.getByRole("button", { name: "Enviar reporte" }).click();
  await expect(report.getByText("Gracias, revisaremos el reporte")).toBeVisible();
  await expect
    .poll(async () => (await db("users").where({ id: c.id }).first()).status)
    .toBe("hidden");
  await report.getByRole("button", { name: "Cerrar" }).click();

  // A deja de ser amigo de D: D desaparece de su lista.
  await pageA.goto(`/amigos/${d.id}`);
  await openOptions(pageA);
  await pageA.getByRole("menuitem", { name: "Dejar de ser amigos" }).click();
  await expect(pageA).toHaveURL(/\/amigos$/);
  await expect(pageA.getByTestId(`friend-${d.id}`)).toHaveCount(0);

  await contextA.close();
  await contextB.close();
});

test("reportar durante una videollamada la corta y oculta al reportado", async ({ browser }) => {
  const a = await createReadyUser({ native: "es", learning: "en", displayName: "Ana Reporta" });
  const e = await createReadyUser({ native: "en", learning: "es", displayName: "Eze Graba" });
  await createMatch(a, e);
  const contextA = await loginContext(browser, a);
  const pageA = await contextA.newPage();
  // Durante la llamada, el menú "…" está en la tarjeta del chat de escritorio (en celular se cuelga
  // primero y se reporta desde el chat).
  await pageA.setViewportSize({ width: 1280, height: 800 });
  await pageA.goto("/amigos");
  const contextE = await loginContext(browser, e);
  const pageE = await contextE.newPage();
  await pageE.goto("/amigos");

  // Sesión extendida (sin fin programado) y videollamada activa, como en video-call.spec.js.
  const invite = pageA
    .getByTestId(`friend-${e.id}`)
    .getByRole("button", { name: "Invitar a practicar" });
  await expect(invite).toBeEnabled();
  await invite.click();
  await pageE.getByRole("dialog").getByRole("button", { name: "Aceptar" }).click();
  for (const page of [pageA, pageE]) {
    await expect(page.getByRole("dialog", { name: "¿Extender la sesión?" })).toBeVisible({
      timeout: 30000,
    });
  }
  await pageA.getByRole("button", { name: "Extender", exact: true }).click();
  await pageE.getByRole("button", { name: "Extender", exact: true }).click();
  await expect(pageA.getByRole("button", { name: "Grabar nota de voz" })).toBeVisible();

  await pageA.getByRole("button", { name: "Videollamada", exact: true }).click();
  await pageA.getByRole("button", { name: "Llamar", exact: true }).click();
  await pageE.getByRole("button", { name: "Aceptar", exact: true }).click();
  const remote = pageA.getByTestId("remote-video");
  await expect
    .poll(() => remote.evaluate((video) => video.videoWidth), { timeout: 15000 })
    .toBeGreaterThan(0);
  const sessionId = Number(new URL(pageA.url()).pathname.split("/").pop());

  await openOptions(pageA);
  await pageA.getByRole("menuitem", { name: "Reportar" }).click();
  const report = pageA.getByRole("dialog");
  await report.getByRole("radio", { name: "Grabó o capturó sin mi consentimiento" }).check();
  await report.getByRole("button", { name: "Enviar reporte" }).click();

  for (const page of [pageA, pageE]) {
    await expect(page.getByTestId("remote-video")).toHaveCount(0);
  }
  const call = await db("video_calls").where({ session_id: sessionId }).first();
  expect(call.end_reason).toBe("reported");
  expect((await db("users").where({ id: e.id }).first()).status).toBe("hidden");

  await contextA.close();
  await contextE.close();
});
