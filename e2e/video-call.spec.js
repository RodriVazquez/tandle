import { expect, test } from "@playwright/test";
import { closeDb, createMatch, createReadyUser, db, loginContext } from "./helpers.js";

// Contrato del paso 37: videollamada dentro de la sesión con la cámara y el micrófono falsos de
// Chromium (playwright.config.js). Cada test extiende la sesión antes de llamar: así el fin
// programado de la sesión E2E (20 s) no corta la llamada.
// Los specs comparten proceso y el pool de helpers.js: el closeDb de un spec anterior lo cierra.
test.beforeAll(() => db.initialize());
test.afterAll(closeDb);

const NOTICE = "Grabar o capturar sin consentimiento está prohibido y es motivo de suspensión.";
const QUALITY = /^(HD 1080p|HD 720p|SD 480p)$/;

async function startExtendedSession(browser, tag) {
  const a = await createReadyUser({ native: "es", learning: "en", displayName: `Ana ${tag}` });
  const b = await createReadyUser({ native: "en", learning: "es", displayName: `Beto ${tag}` });
  await createMatch(a, b);
  const contextA = await loginContext(browser, a);
  const pageA = await contextA.newPage();
  await pageA.goto("/amigos");
  const contextB = await loginContext(browser, b);
  const pageB = await contextB.newPage();
  await pageB.goto("/amigos");

  const invite = pageA
    .getByTestId(`friend-${b.id}`)
    .getByRole("button", { name: "Invitar a practicar" });
  await expect(invite).toBeEnabled();
  await invite.click();
  await pageB.getByRole("dialog").getByRole("button", { name: "Aceptar" }).click();
  await expect(pageA).toHaveURL(/\/sesion\/\d+$/);
  await expect(pageB).toHaveURL(/\/sesion\/\d+$/);

  for (const page of [pageA, pageB]) {
    await expect(page.getByRole("dialog", { name: "¿Extender la sesión?" })).toBeVisible({
      timeout: 30000,
    });
  }
  await pageA.getByRole("button", { name: "Extender", exact: true }).click();
  await pageB.getByRole("button", { name: "Extender", exact: true }).click();
  for (const page of [pageA, pageB]) {
    await expect(page.getByRole("button", { name: "Grabar nota de voz" })).toBeVisible();
  }
  return { a, pageA, pageB, close: () => Promise.all([contextA.close(), contextB.close()]) };
}

async function startCall({ a, pageA, pageB }) {
  await pageA.getByRole("button", { name: "Videollamada", exact: true }).click();
  const callerNotice = pageA.getByRole("dialog", { name: "Iniciar videollamada" });
  await expect(callerNotice).toContainText(NOTICE);
  await callerNotice.getByRole("button", { name: "Acepto y llamar" }).click();
  await expect(pageA.getByText("Llamando…")).toBeVisible();

  const receiverNotice = pageB.getByRole("dialog", {
    name: `${a.display_name} quiere hacer una videollamada`,
  });
  await expect(receiverNotice).toContainText(NOTICE);
  return receiverNotice;
}

async function expectRemoteVideo(page) {
  const remote = page.getByTestId("remote-video");
  await expect(remote).toBeVisible();
  await expect
    .poll(() => remote.evaluate((video) => video.videoWidth), { timeout: 15000 })
    .toBeGreaterThan(0);
  await expect(page.getByTestId("call-quality")).toHaveText(QUALITY);
}

test("los dos aceptan el aviso, se ven, prueban los controles y cuelgan", async ({ browser }) => {
  const session = await startExtendedSession(browser, "Llama");
  const { pageA, pageB } = session;
  const receiverNotice = await startCall(session);
  await receiverNotice.getByRole("button", { name: "Acepto y me uno" }).click();

  await expectRemoteVideo(pageA);
  await expectRemoteVideo(pageB);
  await expect(pageA.getByTestId("local-video")).toBeVisible();

  const mic = pageA.getByRole("button", { name: "Micrófono", exact: true });
  await expect(mic).toHaveAttribute("aria-pressed", "true");
  await mic.click();
  await expect(mic).toHaveAttribute("aria-pressed", "false");
  const camera = pageA.getByRole("button", { name: "Cámara", exact: true });
  await camera.click();
  await expect(camera).toHaveAttribute("aria-pressed", "false");

  await pageA.getByRole("button", { name: "Colgar", exact: true }).click();
  for (const page of [pageA, pageB]) {
    await expect(page.getByTestId("remote-video")).toHaveCount(0);
    await expect(page.getByText("La videollamada terminó")).toBeVisible();
  }
  await session.close();
});

test("si el invitado rechaza, quien llama lo ve y puede volver a llamar", async ({ browser }) => {
  const session = await startExtendedSession(browser, "Rechaza");
  const { pageA } = session;
  const receiverNotice = await startCall(session);
  await receiverNotice.getByRole("button", { name: "Rechazar" }).click();

  await expect(pageA.getByText("Rechazó la videollamada")).toBeVisible();
  await expect(pageA.getByRole("button", { name: "Videollamada", exact: true })).toBeVisible();
  await session.close();
});

test("si la sesión termina con la llamada activa, termina para los dos", async ({ browser }) => {
  const session = await startExtendedSession(browser, "Sale");
  const { pageA, pageB } = session;
  const receiverNotice = await startCall(session);
  await receiverNotice.getByRole("button", { name: "Acepto y me uno" }).click();
  await expectRemoteVideo(pageA);

  await pageA.getByRole("button", { name: "Salir", exact: true }).click();
  await pageA.getByRole("dialog").getByRole("button", { name: "Sí, salir" }).click();
  for (const page of [pageA, pageB]) {
    await expect(page.getByTestId("session-ended")).toBeVisible();
    await expect(page.getByTestId("remote-video")).toHaveCount(0);
  }
  await session.close();
});
