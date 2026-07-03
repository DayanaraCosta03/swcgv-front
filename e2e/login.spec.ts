import { expect, test } from "@playwright/test";
import { ADMIN, gotoLogin, login } from "./helpers";

test.describe("Autenticación", () => {
  test("admin inicia sesión y llega al dashboard", async ({ page }) => {
    await login(page, ADMIN);
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(
      page.getByRole("heading", { name: /Bienvenido de vuelta/i }),
    ).toBeVisible();
  });

  test("credenciales inválidas muestran error en español", async ({ page }) => {
    await gotoLogin(page);
    await page.locator("#email").fill(ADMIN.email);
    await page.locator("#password").fill("claveIncorrecta");
    await page.getByRole("button", { name: "Iniciar sesión" }).click();
    await expect(page.getByRole("alert")).toContainText(/Credenciales inválidas/i);
    await expect(page).not.toHaveURL(/\/dashboard$/);
  });
});
