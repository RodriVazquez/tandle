import { defineConfig, devices } from "@playwright/test";

const port = 3100;

export default defineConfig({
  testDir: "e2e",
  testIgnore: ["**/blueprints/**", "**/node_modules/**"],
  outputDir: "test-results",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 120000,
  expect: {
    timeout: 20000,
  },
  reporter: "list",
  use: {
    baseURL: `http://localhost:${port}`,
    locale: "es-AR",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        viewport: {
          width: 390,
          height: 844,
        },
        launchOptions: {
          args: [
            "--use-fake-ui-for-media-stream",
            "--use-fake-device-for-media-stream",
            "--disable-features=WebRtcHideLocalIpsWithMdns",
          ],
        },
      },
    },
  ],
  webServer: {
    command: "npm run build && node server/index.js",
    url: `http://localhost:${port}/api/health`,
    reuseExistingServer: false,
    timeout: 180000,
    env: {
      NODE_ENV: "test",
      PORT: String(port),
      APP_URL: `http://localhost:${port}`,
      BCRYPT_COST: "4",
      AUTH_RATE_LIMIT_MAX: "1000",
      MAIL_TRANSPORT: "file",
      MAIL_DIR: "tmp/mail-e2e",
      UPLOAD_DIR: "tmp/uploads-e2e",
      SESSION_DURATION_SEC: "20",
      INVITE_TTL_SEC: "15",
      RECONNECT_GRACE_SEC: "8",
      EXTENSION_WINDOW_SEC: "15",
      SUGGESTION_IDLE_SEC: "6",
      STREAK_MIN_PEER_SESSION_SEC: "5",
      ANTHROPIC_API_KEY: "",
      CLOUDFLARE_TURN_KEY_ID: "",
      CLOUDFLARE_TURN_API_TOKEN: "",
      VIDEO_INVITE_TTL_SEC: "15",
    },
  },
});
