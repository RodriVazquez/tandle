import { expect, test } from "@playwright/test";
import { closeDb, createReadyUser, db, loginContext } from "./helpers.js";

// Audio de presentación: se ve en la tarjeta de Descubrir y se borra desde el perfil.
// Los usuarios de este spec tienen como único interés "science", que ningún otro spec usa: así el
// feed sólo muestra a los de acá. El audio se sube con page.request para no depender del micrófono.
// Los specs comparten proceso y el pool de helpers.js: el closeDb de un spec anterior lo cierra.
test.beforeAll(() => db.initialize());
test.afterAll(closeDb);

const ONLY_SCIENCE = { interests: ["science"] };

test("la presentación se escucha en Descubrir y se borra desde el perfil", async ({ browser }) => {
  const a = await createReadyUser({
    native: "es",
    learning: "en",
    displayName: "Ana Intro",
    ...ONLY_SCIENCE,
  });
  const b = await createReadyUser({
    native: "en",
    learning: "es",
    displayName: "Bea Intro",
    ...ONLY_SCIENCE,
  });
  await db("users").where({ id: b.id }).update({ last_active_at: db.fn.now() });

  const contextB = await loginContext(browser, b);
  const pageB = await contextB.newPage();
  const uploaded = await pageB.request.post("/api/me/intro-audio", {
    multipart: {
      audio: { name: "intro.webm", mimeType: "audio/webm", buffer: Buffer.from("intro-de-prueba") },
      durationMs: "12000",
    },
    headers: { "X-Tandem-Client": "1" },
  });
  expect(uploaded.status()).toBe(200);

  const contextA = await loginContext(browser, a);
  const pageA = await contextA.newPage();
  await pageA.goto("/descubrir");
  const card = pageA.getByTestId("candidate");
  await expect(card).toContainText("Bea Intro");
  const player = card.getByRole("button", { name: "Escuchar la presentación de Bea Intro" });
  await expect(player).toBeVisible();
  await expect(player).toContainText("00:12");
  const audio = await pageA.request.get(`/api/users/${b.id}/intro-audio`);
  expect(audio.status()).toBe(200);
  expect(audio.headers()["content-type"]).toContain("audio/webm");

  // B ve su audio en el perfil y lo borra.
  await pageB.goto("/perfil");
  await pageB.getByRole("button", { name: "Editar perfil o foto" }).click();
  await pageB.getByRole("menuitem", { name: "Editar perfil" }).click();
  const section = pageB.getByTestId("intro-audio-section");
  await expect(section.getByRole("heading", { name: "Audio de presentación" })).toBeVisible();
  await expect(section.getByTestId("intro-audio")).toBeVisible();
  await expect(section.getByRole("button", { name: "Volver a grabar" })).toBeVisible();
  await section.getByRole("button", { name: "Borrar audio" }).click();
  await expect(section.getByTestId("intro-audio")).toHaveCount(0);
  await expect(section.getByRole("button", { name: "Grabar presentación" })).toBeVisible();

  // En Descubrir ya no aparece el botón.
  await pageA.reload();
  await expect(card).toContainText("Bea Intro");
  await expect(card.getByTestId("intro-audio")).toHaveCount(0);

  await contextA.close();
  await contextB.close();
});
