import { expect, test, type Page } from "@playwright/test";
import { ADMIN, login } from "./helpers";

async function openCash(page: Page, initialAmount: string) {
  await page.getByRole("button", { name: "Abrir caja" }).first().click();
  await page.locator("#initial-amount").fill(initialAmount);
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Abrir caja" })
    .click();
  await expect(page.getByText("ABIERTA", { exact: true })).toBeVisible();
}

test.describe("Control de caja", () => {
  test("apertura y cierre con arqueo", async ({ page }) => {
    await login(page, ADMIN);
    await page.goto("/caja");

    // Espera a que el estado de caja termine de cargar: aparece el botón de
    // Abrir (cerrada) o el de Cerrar (abierta). El badge por sí solo no sirve
    // porque arranca en "CERRADA" mientras `loading` sigue true.
    const abrir = page.getByRole("button", { name: "Abrir caja" }).first();
    const cerrar = page.getByRole("button", { name: "Cerrar caja" }).first();
    await expect(abrir.or(cerrar)).toBeVisible();

    // Normaliza a ABIERTA (apertura con monto inicial si estaba cerrada).
    if (await abrir.isVisible()) {
      await openCash(page, "100");
    }
    await expect(page.getByText("ABIERTA", { exact: true })).toBeVisible();

    // Cierre con un contado distinto al esperado → el arqueo señala la
    // diferencia con color + texto (accesible, WCAG 1.4.1).
    await cerrar.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText("Efectivo esperado");
    await page.locator("#final-amount").fill("80");
    await expect(dialog.getByText(/Faltante|Sobrante/)).toBeVisible();
    await dialog.getByRole("button", { name: "Cerrar caja" }).click();
    await expect(page.getByText("CERRADA", { exact: true })).toBeVisible();

    // Reapertura: deja la caja ABIERTA para que el POS siga operable.
    await openCash(page, "100");
  });
});
