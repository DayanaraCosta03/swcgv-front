import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { gotoLogin, login } from "./helpers";

// Vistas autenticadas (admin ve todas). El login (`/`) se prueba aparte.
const AUTH_ROUTES = [
  "/dashboard",
  "/pos",
  "/caja",
  "/inventario",
  "/clientes",
  "/proveedores",
  "/historial-ventas",
  "/historial-compras",
  "/configuracion",
];

/** Corre axe (WCAG 2.0/2.1 A y AA) y devuelve solo las violaciones críticas. */
async function criticalViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  return results.violations.filter((v) => v.impact === "critical");
}

test.describe("Accesibilidad (axe, WCAG 2.1 AA)", () => {
  test("página de login (/) sin violaciones críticas", async ({ page }) => {
    await gotoLogin(page);
    const critical = await criticalViolations(page);
    expect(
      critical,
      critical.map((v) => `[${v.id}] ${v.help}`).join("\n"),
    ).toEqual([]);
  });

  // Un solo login y se recorren todas las vistas en la misma página: evita
  // re-loguearse 9 veces (que satura el dev server y golpea el rate-limit).
  test("vistas autenticadas sin violaciones críticas", async ({ page }) => {
    await login(page);

    const appMounted = () => {
      const root = document.getElementById("__nuxt");
      return !!root && root.children.length > 0;
    };

    const failures: string[] = [];
    for (const route of AUTH_ROUTES) {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      // Reintenta una vez si el dev server sirvió una página vacía (flake SSR).
      if (!(await page.evaluate(appMounted))) {
        await page.reload({ waitUntil: "domcontentloaded" });
      }
      await page.waitForFunction(appMounted);
      await page.waitForTimeout(700); // deja asentar datos/gráficos
      const critical = await criticalViolations(page);
      if (critical.length) {
        failures.push(`${route} → ${critical.map((v) => v.id).join(", ")}`);
      }
    }

    expect(
      failures,
      `Vistas con violaciones críticas de axe:\n${failures.join("\n")}`,
    ).toEqual([]);
  });
});
