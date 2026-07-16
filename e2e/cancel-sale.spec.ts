import { expect, test } from "@playwright/test";
import { ADMIN, SELLER, ensureCashOpen, login } from "./helpers";

test.describe("Anulación de ventas con restitución de stock", () => {
  test("Administrador puede anular venta desde la lista y desde el detalle", async ({
    page,
  }) => {
    // 1. Iniciar sesión como administrador
    await login(page, ADMIN);
    await ensureCashOpen(page);

    // 2. Crear una nueva venta para poder anularla
    await page.goto("/pos");
    const firstProduct = page
      .getByRole("button")
      .filter({ has: page.locator("h3") })
      .first();
    await expect(firstProduct).toBeVisible();

    // Obtener stock actual del primer producto para validar restitución posterior
    const stockText = await firstProduct.locator("span.text-xs").innerText();
    const match = stockText.match(/Stock:\s*(\d+)/i);
    const initialStock = match ? parseInt(match[1]!) : 0;

    await page.keyboard.press("F2");
    await expect(page.locator("#pos-search")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByText("Carrito vacío")).toBeHidden();

    await page.locator("#pos-amount-given").fill("9999");
    await page.keyboard.press("F9");
    await expect(
      page.getByRole("heading", { name: /Venta registrada/i }),
    ).toBeVisible();

    // 3. Ir al historial de ventas
    await page.goto("/historial-ventas");

    // Debería existir al menos una venta. La primera de la tabla es la recién creada.
    const firstRow = page.locator("tbody tr").first();
    await expect(firstRow).toBeVisible();

    // Guardar el número de venta
    const saleIdText = await firstRow.locator("td").first().innerText(); // Ej: "#10"
    const saleId = saleIdText.replace("#", "").trim();

    // 4. Probar anulación desde el detalle de la venta
    await firstRow.getByLabel("Ver detalle").click();

    const detailDialog = page.getByRole("dialog");
    await expect(detailDialog).toBeVisible();

    // El botón "Anular venta" debe estar visible para el admin
    const cancelBtnDetail = detailDialog.getByRole("button", {
      name: /Anular venta/i,
    });
    await expect(cancelBtnDetail).toBeVisible();
    await cancelBtnDetail.click();

    // Se muestra el diálogo de confirmación
    const confirmDialog = page.locator("div[role='dialog']").nth(1);
    await expect(confirmDialog).toBeVisible();
    await expect(
      confirmDialog.getByText(
        new RegExp(`¿Seguro que deseas anular la venta\\s*#${saleId}`, "i"),
      ),
    ).toBeVisible();

    // Cancelar en la confirmación para probar el botón "Cerrar/Cancelar"
    await confirmDialog.getByRole("button", { name: /Cancelar/i }).click();
    await expect(confirmDialog).toBeHidden();

    // Volver a cerrar el detalle
    await detailDialog.getByRole("button", { name: /Cerrar/i }).click();
    await expect(detailDialog).toBeHidden();

    // 5. Probar anulación desde el botón de la fila de la tabla
    const cancelBtnRow = firstRow.getByLabel("Anular venta");
    await expect(cancelBtnRow).toBeVisible();
    await cancelBtnRow.click();

    // Confirmar anulación
    await expect(confirmDialog).toBeVisible();
    await confirmDialog.getByRole("button", { name: /Anular Venta/i }).click();

    // Verificar toast de éxito y desaparición de la fila o refresco
    await expect(page.getByText(/Venta anulada correctamente/i)).toBeVisible();
    await expect(confirmDialog).toBeHidden();

    // 6. Verificar restitución del stock en el POS
    await page.goto("/pos");
    const updatedStockText = await firstProduct
      .locator("span.text-xs")
      .innerText();
    const updatedMatch = updatedStockText.match(/Stock:\s*(\d+)/i);
    const finalStock = updatedMatch ? parseInt(updatedMatch[1]!) : 0;

    // Al haber anulado la venta, el stock debe haber regresado a su valor inicial
    expect(finalStock).toBe(initialStock);
  });

  test("Vendedor común NO puede ver botones de anulación", async ({ page }) => {
    // 1. Iniciar sesión como vendedor común
    await login(page, SELLER);

    // 2. Ir al historial de ventas
    await page.goto("/historial-ventas");

    // Debería existir al menos una venta
    const firstRow = page.locator("tbody tr").first();
    await expect(firstRow).toBeVisible();

    // El botón "Anular venta" de la fila no debe existir
    await expect(firstRow.getByLabel("Anular venta")).toBeHidden();

    // Abrir detalle
    await firstRow.getByLabel("Ver detalle").click();
    const detailDialog = page.getByRole("dialog");
    await expect(detailDialog).toBeVisible();

    // El botón "Anular venta" en el detalle no debe existir
    await expect(
      detailDialog.getByRole("button", { name: /Anular venta/i }),
    ).toBeHidden();
  });
});
