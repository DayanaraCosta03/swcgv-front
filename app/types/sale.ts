import type { Client } from "~/types/client";
import type { Product } from "~/types/product";

export type PaymentMethod =
  | "EFECTIVO"
  | "TARJETA"
  | "YAPE"
  | "PLIN"
  | "TRANSFERENCIA";
export type DocumentType = "BOLETA" | "FACTURA" | "TICKET";

// Etiquetas legibles para mostrar en la interfaz y los comprobantes.
export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  EFECTIVO: "Efectivo",
  TARJETA: "Tarjeta",
  YAPE: "Yape",
  PLIN: "Plin",
  TRANSFERENCIA: "Transferencia bancaria",
};

// Métodos ofrecidos en el POS (fiel al Figma: Efectivo, Tarjeta, Yape).
export const POS_PAYMENT_METHODS: PaymentMethod[] = [
  "EFECTIVO",
  "TARJETA",
  "YAPE",
];

export const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  BOLETA: "Boleta de venta",
  FACTURA: "Factura",
  TICKET: "Ticket",
};

export const PAYMENT_METHOD_OPTIONS = (
  Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]
).map((value) => ({ value, label: PAYMENT_METHOD_LABELS[value] }));

export const DOCUMENT_TYPE_OPTIONS = (
  Object.keys(DOCUMENT_TYPE_LABELS) as DocumentType[]
).map((value) => ({ value, label: DOCUMENT_TYPE_LABELS[value] }));

export interface SaleItem {
  id: number;
  quantity: number;
  // Postgres devuelve los `decimal` como string (ej. "12.50").
  unitPrice: string;
  totalPrice: string;
  product: Product;
}

export interface Sale {
  id: number;
  saleDate: string;
  totalAmount: string;
  paymentMethod: PaymentMethod;
  documentType: DocumentType;
  // Nro. de operación cuando el pago fue por Yape (persistido en F2.3).
  yapeOperation?: string | null;
  client?: Client | null;
  // Solo viene en el detalle (GET /sales/:id), no en el historial.
  saleItems?: SaleItem[];
}

export interface SaleListResponse {
  items: Sale[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

// --- Payload para registrar una venta (POST /sales) ---
export interface CreateSaleItem {
  productId: number;
  quantity: number;
}

/**
 * Cliente inline capturado en el POS (nombre + DNI/RUC, texto libre). El back
 * hace "buscar-o-crear" por documento y lo enlaza a la venta.
 */
export interface CreateSaleCustomer {
  name: string;
  document?: string;
  documentType?: "DNI" | "RUC";
}

export interface CreateSalePayload {
  clientId?: number;
  customer?: CreateSaleCustomer;
  paymentMethod: PaymentMethod;
  documentType: DocumentType;
  // uuid generado al iniciar el cobro: un reintento de red no duplica la venta.
  // Opcional en el tipo (el back genera una si falta); el POS siempre la envía.
  idempotencyKey?: string;
  // Nro. de operación cuando el método es YAPE.
  yapeOperation?: string;
  items: CreateSaleItem[];
}
