import type { User } from "~/types/auth";

/**
 * Middleware de ruta para páginas solo-admin (p. ej. Historial de Compras).
 * El sidebar ya oculta estos enlaces al vendedor; esto bloquea además el
 * acceso por URL directa. Se usa con `definePageMeta({ middleware: "admin" })`.
 */
export default defineNuxtRouteMiddleware(() => {
  const user = useCookie<User | null>("user_info");
  if (user.value?.role !== "admin") {
    return navigateTo("/dashboard");
  }
});
