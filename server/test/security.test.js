import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../app.js";

const INDEX = "client/dist/index.html";

// Directivas de la CSP como { "script-src": ["'self'", ...], ... }.
function parseCsp(header) {
  const directives = {};
  for (const part of header.split(";")) {
    const [name, ...values] = part.trim().split(/\s+/);
    if (name) {
      directives[name] = values;
    }
  }
  return directives;
}

// Calculado acá a mano, independiente de server/lib/security.js.
function expectedThemeHash() {
  const html = readFileSync(INDEX, "utf8");
  const start = html.indexOf("<script>") + "<script>".length;
  const end = html.indexOf("</script>", start);
  const digest = createHash("sha256").update(html.slice(start, end), "utf8").digest("base64");
  return `'sha256-${digest}'`;
}

describe("headers de seguridad", () => {
  let app;

  beforeAll(() => {
    if (!existsSync(INDEX)) {
      throw new Error("Falta client/dist: corré npm run build antes de este test");
    }
    app = createApp();
  });

  it("GET / manda una CSP con el hash del script de tema y sin unsafe-inline", async () => {
    const res = await request(app).get("/");
    expect(res.status).toBe(200);
    const csp = parseCsp(res.headers["content-security-policy"]);
    expect(csp["script-src"]).toContain("'self'");
    expect(csp["script-src"]).toContain(expectedThemeHash());
    expect(csp["script-src"]).not.toContain("'unsafe-inline'");
    expect(csp["default-src"]).toEqual(["'self'"]);
    expect(csp["connect-src"]).toEqual(["'self'"]);
    expect(csp["object-src"]).toEqual(["'none'"]);
    expect(csp["frame-ancestors"]).toEqual(["'none'"]);
    // Google Fonts (hoja y archivos).
    expect(csp["style-src"]).toEqual(["'self'", "https://fonts.googleapis.com"]);
    expect(csp["font-src"]).toContain("https://fonts.gstatic.com");
    expect(csp).not.toHaveProperty("upgrade-insecure-requests");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-powered-by"]).toBeUndefined();
    expect(res.headers["strict-transport-security"]).toBeUndefined();
  });

  it("toda respuesta lleva Permissions-Policy y media-src con self y blob:", async () => {
    for (const path of ["/", "/api/health", "/api/no-existe"]) {
      const res = await request(app).get(path);
      expect(res.headers["permissions-policy"], path).toBe(
        "camera=(self), microphone=(self), geolocation=()",
      );
      const csp = parseCsp(res.headers["content-security-policy"]);
      expect(csp["media-src"], path).toEqual(expect.arrayContaining(["'self'", "blob:"]));
    }
  });

  it("en producción la config sale con 1 y nombra cada variable faltante", () => {
    const result = spawnSync(
      process.execPath,
      ["--input-type=module", "-e", "await import('./server/config.js')"],
      {
        env: {
          ...process.env,
          NODE_ENV: "production",
          SESSION_SECRET: "",
          DATABASE_URL: "",
          ANTHROPIC_API_KEY: "",
        },
        encoding: "utf8",
      },
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("SESSION_SECRET");
    expect(result.stderr).toContain("DATABASE_URL");
    expect(result.stderr).toContain("ANTHROPIC_API_KEY");
  });
});
