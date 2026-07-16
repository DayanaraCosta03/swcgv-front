import { API_URL } from "~/constants/api";
import type { CreateSalePayload, Sale, SaleListResponse } from "~/types/sale";

/** Filtros del historial de ventas soportados por el back (`GET /sales`). */
export interface SaleFilters {
  startDate?: string;
  endDate?: string;
  clientId?: number;
  order?: "ASC" | "DESC";
  page?: number;
  limit?: number;
}

/**
 * Store de ventas. Encapsula el `POST /sales` del POS (F5.2, idempotente) y el
 * listado/detalle para el Historial de Ventas (F6.2). La idempotencia la
 * garantiza el back: reenviar el mismo `idempotencyKey` devuelve la venta ya
 * registrada en vez de duplicarla.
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

  /** Historial de ventas (paginado; filtros por fecha/cliente en el back). */
  async function fetchAll(filters: SaleFilters = {}): Promise<SaleListResponse> {
    const query: Record<string, string | number> = {
      order: filters.order ?? "DESC",
      page: filters.page ?? 1,
      limit: filters.limit ?? 1000,
    };
    if (filters.startDate) query.startDate = filters.startDate;
    if (filters.endDate) query.endDate = filters.endDate;
    if (filters.clientId) query.clientId = filters.clientId;

    return $fetch<SaleListResponse>(`${API_URL}/sales`, {
      query,
      headers: authHeaders(),
    });
  }

  /** Detalle de una venta con sus ítems (`GET /sales/:id`). */
  async function fetchOne(id: number): Promise<Sale> {
    return $fetch<Sale>(`${API_URL}/sales/${id}`, { headers: authHeaders() });
  }

  /** Anular una venta y devolver el stock (`DELETE /sales/:id`). */
  async function remove(id: number): Promise<{ id: number }> {
    return $fetch<{ id: number }>(`${API_URL}/sales/${id}`, {
      method: "DELETE",
      headers: authHeaders(),
    });
  }

  return { submitting, error, create, fetchAll, fetchOne, remove };
});

/** Extrae un mensaje de error legible (en español) de un error de $fetch. */
function extractError(err: unknown): string {
  const data = (err as { data?: { message?: string | string[] } })?.data;
  if (data?.message) {
    return Array.isArray(data.message) ? data.message[0]! : data.message;
  }
  return "No se pudo registrar la venta. Revisa tu conexión e inténtalo de nuevo.";
}
