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
  await callerNotice.getByRole("button", { name: "Llamar", exact: true }).click();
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
  await receiverNotice.getByRole("button", { name: "Aceptar", exact: true }).click();

  await expectRemoteVideo(pageA);
  await expectRemoteVideo(pageB);
  await expect(pageA.getByTestId("local-video")).toBeVisible();

  // Cambiar de tamaño a mitad de la llamada (celular ↔ escritorio) no la corta.
  await pageA.setViewportSize({ width: 1280, height: 800 });
  await expectRemoteVideo(pageA);
  await pageA.setViewportSize({ width: 390, height: 844 });
  await expectRemoteVideo(pageA);

  const mic = pageA.getByRole("button", { name: "Micrófono", exact: true });
  await expect(mic).toHaveAttribute("aria-pressed", "true");
  await mic.click();
  await expect(mic).toHaveAttribute("aria-pressed", "false");
  const camera = pageA.getByRole("button", { name: "Cámara", exact: true });
  await camera.click();
  await expect(camera).toHaveAttribute("aria-pressed", "false");
  // Sin cámara, el otro ve el personaje de quien la apagó en lugar del video; al prenderla, vuelve.
  await expect(pageB.getByTestId("call-partner-face")).toBeVisible();
  await camera.click();
  await expect(pageB.getByTestId("call-partner-face")).toHaveCount(0);

  await pageA.getByRole("button", { name: "Colgar", exact: true }).click();
  for (const page of [pageA, pageB]) {
    await expect(page.getByTestId("remote-video")).toHaveCount(0);
    await expect(page.getByText("La videollamada finalizó")).toBeVisible();
  }
  await session.close();
});

test("si el invitado rechaza, quien llama lo ve y puede volver a llamar", async ({ browser }) => {
  const session = await startExtendedSession(browser, "Rechaza");
  const { pageA } = session;
  const receiverNotice = await startCall(session);
  await receiverNotice.getByRole("button", { name: "Rechazar" }).click();

  await expect(pageA.getByText(/^Beto .+ rechazó la videollamada$/)).toBeVisible();
  await expect(pageA.getByRole("button", { name: "Videollamada", exact: true })).toBeVisible();
  await session.close();
});

test("si la sesión termina con la llamada activa, termina para los dos", async ({ browser }) => {
  const session = await startExtendedSession(browser, "Sale");
  const { pageA, pageB } = session;
  // Durante la llamada no hay "Salir": la sesión se termina bloqueando desde el menú "…" de la
  // tarjeta del chat, en escritorio (video grande a la izquierda y chat a la derecha).
  await pageA.setViewportSize({ width: 1280, height: 800 });
  const receiverNotice = await startCall(session);
  await receiverNotice.getByRole("button", { name: "Aceptar", exact: true }).click();
  await expectRemoteVideo(pageA);

  await pageA.getByRole("button", { name: "Opciones", exact: true }).click();
  await pageA.getByRole("menuitem", { name: "Bloquear" }).click();
  await pageA.getByRole("dialog").getByRole("button", { name: "Bloquear" }).click();
  for (const page of [pageA, pageB]) {
    await expect(page.getByTestId("session-ended")).toBeVisible();
    await expect(page.getByTestId("remote-video")).toHaveCount(0);
  }
  await session.close();
});

test("en celular el chat se abre dentro de la llamada y el video sube", async ({ browser }) => {
  const session = await startExtendedSession(browser, "Chatea");
  const { pageA, pageB } = session;
  const receiverNotice = await startCall(session);
  await receiverNotice.getByRole("button", { name: "Aceptar", exact: true }).click();
  await expectRemoteVideo(pageA);

  const chatButton = pageA.getByRole("button", { name: "Chat de la sesión" });
  await expect(chatButton).toHaveAttribute("aria-expanded", "false");
  await chatButton.click();
  await expect(chatButton).toHaveAttribute("aria-expanded", "true");
  const chat = pageA.getByTestId("call-chat");
  await expect(chat).toBeVisible();
  // El video sigue a la vista, arriba del chat.
  const video = await pageA.getByTestId("remote-video").boundingBox();
  const panel = await chat.boundingBox();
  expect((video?.y ?? 0) + (video?.height ?? 0)).toBeLessThanOrEqual((panel?.y ?? 0) + 1);

  await chat.getByLabel("Mensaje").fill("Se corta un poco el audio");
  await chat.getByRole("button", { name: "Enviar", exact: true }).click();
  await expect(chat.getByTestId("message").filter({ hasText: "Se corta un poco" })).toBeVisible();
  await pageB.getByRole("button", { name: "Chat de la sesión" }).click();
  await expect(
    pageB.getByTestId("call-chat").getByTestId("message").filter({ hasText: "Se corta un poco" }),
  ).toBeVisible();

  await chatButton.click();
  await expect(chat).toHaveCount(0);
  await pageA.getByRole("button", { name: "Colgar", exact: true }).click();
  await session.close();
});
