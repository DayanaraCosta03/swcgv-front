import type { Product } from "~/types/product";
import type { Supplier } from "~/types/supplier";

/** Una línea de la compra. Los `decimal` llegan como string desde el back. */
export interface PurchaseItem {
  id: number;
  quantity: number;
  // Costo unitario pactado (el back lo guarda en `unitPrice`).
  unitPrice: string;
  totalPrice: string;
  product: Product;
}

export interface Purchase {
  id: number;
  date: string;
  total: string;
  supplier: Supplier;
  // Solo viene en el detalle (GET /purchases/:id), no en el historial.
  purchaseItems?: PurchaseItem[];
}

export interface PurchaseListResponse {
  items: Purchase[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

// --- Payload para registrar una compra (POST /purchases) ---
export interface CreatePurchaseItem {
  productId: number;
  quantity: number;
  unitCost: number;
}

export interface CreatePurchasePayload {
  supplierId: number;
  items: CreatePurchaseItem[];
}
