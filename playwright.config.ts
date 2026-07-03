import { defineConfig, devices } from "@playwright/test";

/**
 * Config de Playwright (F8.1). Los E2E corren contra el entorno local COMPLETO
 * (front :3000 + back :8000 + Postgres con seeds). Levanta todo antes:
 *   docker compose up -d   (raíz del workspace)
 *   npm run seed           (swcgv-back)  → admin + seller
 *   npm run start:dev      (swcgv-back)
 *   npm run dev            (swcgv-front)
 *
 * Serial (workers:1, sin paralelismo) porque los flujos comparten estado de
 * servidor (caja abierta/cerrada, stock). El orden alfabético de archivos deja
 * la venta (pos-sale) al final, que abre la caja por su cuenta si hiciera falta.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  timeout: 30_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: "http://localhost:3000",
    trace: "on-first-retry",
    locale: "es-PE",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
  ],
});
