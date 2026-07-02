import type { Product } from "~/types/product";

export type CartDocType = "DNI" | "RUC";

export interface CartItem {
  productId: number;
  name: string;
  price: number; // precio unitario (los decimals vienen como string del back)
  quantity: number;
  stock: number; // stock disponible, para validar que no se exceda
}

/**
 * Estado del carrito del POS (F5.1). Sigue el CartState del prototipo Figma:
 * ítems + datos opcionales del cliente (texto libre). El cobro (método de pago,
 * montos, POST /sales, idempotencia) se conecta en F5.2. El cliente se
 * persistirá en la venta (buscar-o-crear por documento) en F5.2 — ver
 * progreso/decision-pendiente-clientes-proveedores.md.
 */
export const useCartStore = defineStore("cart", () => {
  const items = ref<CartItem[]>([]);

  // Cliente opcional (texto libre, como el Figma).
  const customerName = ref("");
  const documentType = ref<CartDocType>("DNI");
  const customerDocument = ref("");

  const totalItems = computed(() =>
    items.value.reduce((sum, i) => sum + i.quantity, 0),
  );
  const total = computed(() =>
    items.value.reduce((sum, i) => sum + i.price * i.quantity, 0),
  );
  const isEmpty = computed(() => items.value.length === 0);

  const find = (productId: number) =>
    items.value.find((i) => i.productId === productId);

  /** Agrega una unidad. Devuelve false si no hay stock disponible. */
  function addProduct(product: Product): boolean {
    if (product.stock <= 0) return false;
    const existing = find(product.id);
    if (existing) {
      if (existing.quantity >= existing.stock) return false;
      existing.quantity += 1;
      return true;
    }
    items.value.push({
      productId: product.id,
      name: product.name,
      price: Number(product.price),
      quantity: 1,
      stock: product.stock,
    });
    return true;
  }

  /** Fija la cantidad. Devuelve false si excede el stock. Si <= 0, elimina. */
  function setQuantity(productId: number, quantity: number): boolean {
    const item = find(productId);
    if (!item) return false;
    if (quantity <= 0) {
      removeItem(productId);
      return true;
    }
    if (quantity > item.stock) return false;
    item.quantity = quantity;
    return true;
  }

  function increment(productId: number): boolean {
    const item = find(productId);
    if (!item) return false;
    return setQuantity(productId, item.quantity + 1);
  }

  function decrement(productId: number): boolean {
    const item = find(productId);
    if (!item) return false;
    return setQuantity(productId, item.quantity - 1);
  }

  function removeItem(productId: number) {
    items.value = items.value.filter((i) => i.productId !== productId);
  }

  function clear() {
    items.value = [];
    customerName.value = "";
    customerDocument.value = "";
    documentType.value = "DNI";
  }

  return {
    items,
    customerName,
    documentType,
    customerDocument,
    totalItems,
    total,
    isEmpty,
    addProduct,
    setQuantity,
    increment,
    decrement,
    removeItem,
    clear,
  };
});
