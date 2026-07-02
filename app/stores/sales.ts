import { API_URL } from "~/constants/api";
import type { CreateSalePayload, Sale } from "~/types/sale";

/**
 * Store de ventas (F5.2). Encapsula el POST /sales del POS con estado de carga y
 * error para el flujo de cobro. La idempotencia la garantiza el back: reenviar
 * el mismo `idempotencyKey` devuelve la venta ya registrada en vez de duplicarla.
 */
export const useSalesStore = defineStore("sales", () => {
  const token = useCookie<string | null>("auth_token");
  const authHeaders = (): Record<string, string> =>
    token.value ? { Authorization: `Bearer ${token.value}` } : {};

  const submitting = ref(false);
  const error = ref<string | null>(null);

  async function create(payload: CreateSalePayload): Promise<Sale | null> {
    submitting.value = true;
    error.value = null;
    try {
      const sale = await $fetch<Sale>(`${API_URL}/sales`, {
        method: "POST",
        body: payload,
        headers: authHeaders(),
      });
      return sale;
    } catch (err: unknown) {
      error.value = extractError(err);
      return null;
    } finally {
      submitting.value = false;
    }
  }

  return { submitting, error, create };
});

/** Extrae un mensaje de error legible (en español) de un error de $fetch. */
function extractError(err: unknown): string {
  const data = (err as { data?: { message?: string | string[] } })?.data;
  if (data?.message) {
    return Array.isArray(data.message) ? data.message[0]! : data.message;
  }
  return "No se pudo registrar la venta. Revisa tu conexión e inténtalo de nuevo.";
}
