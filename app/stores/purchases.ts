import { API_URL } from "~/constants/api";
import type {
  CreatePurchasePayload,
  Purchase,
  PurchaseListResponse,
} from "~/types/purchase";

/** Filtros del historial de compras soportados por el back (`GET /purchases`). */
export interface PurchaseFilters {
  supplierId?: number;
  startDate?: string;
  endDate?: string;
  order?: "ASC" | "DESC";
  page?: number;
  limit?: number;
}

/**
 * Store de compras (F6.2). Listado, detalle y registro. Registrar una compra
 * (`POST /purchases`, solo admin) suma stock y actualiza el costo de cada
 * producto de forma transaccional en el back.
 */
export const usePurchasesStore = defineStore("purchases", () => {
  const token = useCookie<string | null>("auth_token");
  const authHeaders = (): Record<string, string> =>
    token.value ? { Authorization: `Bearer ${token.value}` } : {};

  const submitting = ref(false);
  const error = ref<string | null>(null);

  async function fetchAll(
    filters: PurchaseFilters = {},
  ): Promise<PurchaseListResponse> {
    const query: Record<string, string | number> = {
      order: filters.order ?? "DESC",
      page: filters.page ?? 1,
      limit: filters.limit ?? 1000,
    };
    if (filters.supplierId) query.supplierId = filters.supplierId;
    if (filters.startDate) query.startDate = filters.startDate;
    if (filters.endDate) query.endDate = filters.endDate;

    return $fetch<PurchaseListResponse>(`${API_URL}/purchases`, {
      query,
      headers: authHeaders(),
    });
  }

  async function fetchOne(id: number): Promise<Purchase> {
    return $fetch<Purchase>(`${API_URL}/purchases/${id}`, {
      headers: authHeaders(),
    });
  }

  async function create(
    payload: CreatePurchasePayload,
  ): Promise<Purchase | null> {
    submitting.value = true;
    error.value = null;
    try {
      return await $fetch<Purchase>(`${API_URL}/purchases`, {
        method: "POST",
        body: payload,
        headers: authHeaders(),
      });
    } catch (err: unknown) {
      error.value = extractError(err);
      return null;
    } finally {
      submitting.value = false;
    }
  }

  return { submitting, error, fetchAll, fetchOne, create };
});

/** Extrae un mensaje de error legible (en español) de un error de $fetch. */
function extractError(err: unknown): string {
  const data = (err as { data?: { message?: string | string[] } })?.data;
  if (data?.message) {
    return Array.isArray(data.message) ? data.message[0]! : data.message;
  }
  return "No se pudo registrar la compra. Revisa los datos e inténtalo de nuevo.";
}
