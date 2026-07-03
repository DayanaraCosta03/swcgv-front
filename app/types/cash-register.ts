import type { PaymentMethod } from "~/types/sale";

export type CashRegisterStatus = "OPEN" | "CLOSED";

/**
 * Sesión de caja (contrato del back, módulo cash-register — handoff F2.1).
 * OJO con los montos: `POST open/close` los devuelven como número (recién
 * asignados) y `GET current` los devuelve como string (TypeORM lee `decimal`
 * como string). El front siempre los coacciona con `Number()`.
 */
export interface CashRegister {
  id: number;
  userId: number;
  openedAt: string;
  closedAt: string | null;
  initialAmount: string | number;
  finalAmount: string | number | null;
  expectedAmount: string | number | null;
  difference: string | number | null;
  status: CashRegisterStatus;
}

export interface CashRegisterListResponse {
  items: CashRegister[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

/**
 * Resumen en vivo de las ventas registradas desde la apertura de la caja
 * (diseño Figma "Resumen de Ventas del Día"). Se calcula en el front a partir
 * del historial de ventas, ya que el back solo computa el arqueo al cerrar.
 */
export interface CashDaySummary {
  totalSales: number;
  totalCash: number;
  totalCard: number;
  totalYape: number;
  count: number;
  cashCount: number;
  cardCount: number;
  yapeCount: number;
}

export const EMPTY_DAY_SUMMARY: CashDaySummary = {
  totalSales: 0,
  totalCash: 0,
  totalCard: 0,
  totalYape: 0,
  count: 0,
  cashCount: 0,
  cardCount: 0,
  yapeCount: 0,
};

/** Métodos de pago que cuentan como "efectivo esperado" en el arqueo. */
export const CASH_METHOD: PaymentMethod = "EFECTIVO";
