import { expect, test } from "@playwright/test";
import { ADMIN, ensureCashOpen, login } from "./helpers";

test.describe("Punto de venta", () => {
  test("venta completa por teclado (efectivo)", async ({ page }) => {
    await login(page, ADMIN);
    await ensureCashOpen(page);

    await page.goto("/pos");

    // El catálogo debe tener al menos un producto con stock.
    const firstProduct = page
      .getByRole("button")
      .filter({ has: page.locator("h3") })
      .first();
    await expect(firstProduct).toBeVisible();

    // 100% teclado: F2 enfoca el buscador, Enter agrega el producto resaltado.
    await page.keyboard.press("F2");
    await expect(page.locator("#pos-search")).toBeFocused();
    await page.keyboard.press("Enter");

    // El carrito deja de estar vacío.
    await expect(page.getByText("Carrito vacío")).toBeHidden();

    // Cobro en efectivo: monto suficiente habilita el cobro.
    await page.locator("#pos-amount-given").fill("9999");

    // F9 cobra sin usar el ratón.
    await page.keyboard.press("F9");

    // Confirmación de venta.
    await expect(
      page.getByRole("heading", { name: /Venta registrada/i }),
    ).toBeVisible();
    await expect(page.getByText(/Venta procesada exitosamente/i)).toBeVisible();
  });
});
