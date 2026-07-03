import { API_URL } from "~/constants/api";
import type {
  CashDaySummary,
  CashRegister,
  CashRegisterListResponse,
} from "~/types/cash-register";
import { EMPTY_DAY_SUMMARY } from "~/types/cash-register";
import type { SaleListResponse } from "~/types/sale";

/**
 * Store de caja (F6.1), COMPARTIDO por la pantalla Caja y el POS.
 *
 * - `current` es la caja abierta del usuario (o la última cerrada tras cerrar,
 *   para poder mostrar el arqueo). `isOpen` distingue ambos casos.
 * - El POS solo necesita `isOpen` para bloquear/desbloquear la venta.
 * - El arqueo real lo calcula el back al cerrar; para el resumen en vivo el
 *   front suma las ventas desde la apertura (`fetchDaySummary`).
 */
export const useCashRegisterStore = defineStore("cashRegister", () => {
  const token = useCookie<string | null>("auth_token");
  const authHeaders = (): Record<string, string> =>
    token.value ? { Authorization: `Bearer ${token.value}` } : {};

  const current = ref<CashRegister | null>(null);
  const summary = ref<CashDaySummary>({ ...EMPTY_DAY_SUMMARY });
  const history = ref<CashRegister[]>([]);
  const historyPages = ref(0);

  // Arranca en `true`: antes de la primera consulta no sabemos el estado de la
  // caja, y así evitamos el parpadeo "CERRADA"→"ABIERTA" (y el banner del POS)
  // mientras `fetchCurrent` resuelve.
  const loading = ref(true);
  const submitting = ref(false);
  const error = ref<string | null>(null);

  const isOpen = computed(() => current.value?.status === "OPEN");

  /** Efectivo esperado en vivo: monto inicial + ventas en efectivo del día. */
  const expectedCash = computed(() => {
    if (!isOpen.value || !current.value) return 0;
    return Number(current.value.initialAmount) + summary.value.totalCash;
  });

  async function fetchCurrent() {
    loading.value = true;
    error.value = null;
    try {
      current.value = await $fetch<CashRegister | null>(
        `${API_URL}/cash-register/current`,
        { headers: authHeaders() },
      );
      if (isOpen.value) {
        await fetchDaySummary();
      } else {
        summary.value = { ...EMPTY_DAY_SUMMARY };
      }
    } catch (err: unknown) {
      current.value = null;
      error.value = extractError(err, "No se pudo consultar el estado de la caja.");
    } finally {
      loading.value = false;
    }
  }

  async function open(initialAmount: number): Promise<boolean> {
    submitting.value = true;
    error.value = null;
    try {
      current.value = await $fetch<CashRegister>(
        `${API_URL}/cash-register/open`,
        { method: "POST", body: { initialAmount }, headers: authHeaders() },
      );
      summary.value = { ...EMPTY_DAY_SUMMARY };
      return true;
    } catch (err: unknown) {
      error.value = extractError(err, "No se pudo abrir la caja.");
      return false;
    } finally {
      submitting.value = false;
    }
  }

  async function close(finalAmount: number): Promise<boolean> {
    submitting.value = true;
    error.value = null;
    try {
      // La respuesta trae el arqueo (expectedAmount, difference); se conserva
      // en `current` (ya cerrada) para mostrarlo tras el cierre.
      current.value = await $fetch<CashRegister>(
        `${API_URL}/cash-register/close`,
        { method: "POST", body: { finalAmount }, headers: authHeaders() },
      );
      return true;
    } catch (err: unknown) {
      error.value = extractError(err, "No se pudo cerrar la caja.");
      return false;
    } finally {
      submitting.value = false;
    }
  }

  /**
   * Suma las ventas registradas desde la apertura de la caja, agrupadas por
   * método de pago. Pide el historial desde la fecha de apertura y filtra en
   * cliente por el instante exacto de apertura.
   */
  async function fetchDaySummary() {
    if (!current.value || current.value.status !== "OPEN") return;
    const openedAt = current.value.openedAt;
    const startDate = openedAt.slice(0, 10); // YYYY-MM-DD
    const openedTime = new Date(openedAt).getTime();

    const res = await $fetch<SaleListResponse>(`${API_URL}/sales`, {
      query: { startDate, order: "ASC", page: 1, limit: 1000 },
      headers: authHeaders(),
    });

    const acc: CashDaySummary = { ...EMPTY_DAY_SUMMARY };
    for (const sale of res.items) {
      if (new Date(sale.saleDate).getTime() < openedTime) continue;
      const amount = Number(sale.totalAmount);
      acc.totalSales += amount;
      acc.count += 1;
      if (sale.paymentMethod === "EFECTIVO") {
        acc.totalCash += amount;
        acc.cashCount += 1;
      } else if (sale.paymentMethod === "TARJETA") {
        acc.totalCard += amount;
        acc.cardCount += 1;
      } else if (sale.paymentMethod === "YAPE") {
        acc.totalYape += amount;
        acc.yapeCount += 1;
      }
    }
    summary.value = acc;
  }

  /** Historial de cajas (solo admin). */
  async function fetchHistory(page = 1, limit = 20) {
    loading.value = true;
    try {
      const res = await $fetch<CashRegisterListResponse>(
        `${API_URL}/cash-register`,
        { query: { page, limit, order: "DESC" }, headers: authHeaders() },
      );
      history.value = res.items;
      historyPages.value = res.pages;
    } finally {
      loading.value = false;
    }
  }

  return {
    current,
    summary,
    history,
    historyPages,
    loading,
    submitting,
    error,
    isOpen,
    expectedCash,
    fetchCurrent,
    open,
    close,
    fetchDaySummary,
    fetchHistory,
  };
});

/** Extrae un mensaje de error legible (en español) de un error de $fetch. */
function extractError(err: unknown, fallback: string): string {
  const data = (err as { data?: { message?: string | string[] } })?.data;
  if (data?.message) {
    return Array.isArray(data.message) ? data.message[0]! : data.message;
  }
  return fallback;
}
