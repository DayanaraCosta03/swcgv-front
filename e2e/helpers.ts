import { expect, type Page } from "@playwright/test";

export const ADMIN = { email: "dcosta@unitru.edu.pe", password: "Password123!" };
export const SELLER = { email: "vendedor@vivero.com", password: "Password123!" };

/**
 * Abre `/` y espera a que Nuxt HIDRATE antes de interactuar. Sin esto, un click
 * sobre el botón de submit antes de la hidratación dispara el submit NATIVO del
 * form (GET `/?…`) y recarga la página en bucle en vez de ejecutar `onSubmit`.
 */
export async function gotoLogin(page: Page) {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  // Timeout amplio: el dev server puede tardar en pintar bajo carga (la suite
  // de axe audita muchas vistas seguidas).
  await page.locator("#email").waitFor({ state: "visible", timeout: 20_000 });
  // El botón sólo previene el submit nativo una vez hidratada la app Vue. Vue
  // fija `__vue_app__` en el contenedor (#__nuxt) al montar/hidratar.
  await page.waitForFunction(() => {
    const root = document.getElementById("__nuxt");
    return !!root && "__vue_app__" in root;
  });
}

/**
 * Inicia sesión por la UI (form de `/`) y espera el redirect a `/dashboard`.
 * Deja las cookies de auth listas en el contexto para el resto del test.
 */
export async function login(
  page: Page,
  user: { email: string; password: string } = ADMIN,
) {
  await gotoLogin(page);
  await page.locator("#email").fill(user.email);
  await page.locator("#password").fill(user.password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await page.waitForURL("**/dashboard");
}

/**
 * Garantiza que la caja del usuario esté ABIERTA (la abre con un monto inicial
 * si estaba cerrada). Necesario antes de vender en el POS.
 */
export async function ensureCashOpen(page: Page, initialAmount = "100") {
  await page.goto("/caja");
  const closed = page.getByRole("button", { name: "Abrir caja" }).first();
  // Espera a que el estado de caja termine de cargar (aparece el badge).
  await expect(page.getByText(/ABIERTA|CERRADA/).first()).toBeVisible();
  if (await closed.isVisible().catch(() => false)) {
    await closed.click();
    await page.locator("#initial-amount").fill(initialAmount);
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Abrir caja" })
      .click();
    await expect(page.getByText("ABIERTA")).toBeVisible();
  }
}
