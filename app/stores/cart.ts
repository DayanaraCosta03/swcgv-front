import type { PaymentMethod } from "~/types/sale";
import type { Product } from "~/types/product";

export type CartDocType = "DNI" | "RUC";

/** Genera una clave de idempotencia (uuid) para la venta en curso. */
function makeIdempotencyKey(): string {
  return typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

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

  // --- Cobro (F5.2). Método de pago y montos como texto (inputs). ---
  const paymentMethod = ref<PaymentMethod>("EFECTIVO");
  const amountGiven = ref(""); // efectivo recibido
  const yapeOperation = ref(""); // nro. de operación Yape
  const yapeAmount = ref(""); // monto pagado por Yape
  // Clave de idempotencia de la venta en curso (regenerada tras cada venta).
  const idempotencyKey = ref(makeIdempotencyKey());

  const totalItems = computed(() =>
    items.value.reduce((sum, i) => sum + i.quantity, 0),
  );
  const total = computed(() =>
    items.value.reduce((sum, i) => sum + i.price * i.quantity, 0),
  );
  const isEmpty = computed(() => items.value.length === 0);

  const isCash = computed(() => paymentMethod.value === "EFECTIVO");
  const isYape = computed(() => paymentMethod.value === "YAPE");

  const parsedAmountGiven = computed(() => Number(amountGiven.value) || 0);
  const parsedYapeAmount = computed(() => Number(yapeAmount.value) || 0);

  // Vuelto en efectivo (0 si no aplica o si aún no cubre el total).
  const change = computed(() =>
    isCash.value ? Math.max(0, parsedAmountGiven.value - total.value) : 0,
  );

  // Monto que falta para cubrir el total (efectivo o Yape).
  const missingAmount = computed(() => {
    if (isEmpty.value) return 0;
    if (isCash.value && parsedAmountGiven.value > 0)
      return Math.max(0, total.value - parsedAmountGiven.value);
    if (isYape.value && parsedYapeAmount.value > 0)
      return Math.max(0, total.value - parsedYapeAmount.value);
    return 0;
  });

  const isCashInsufficient = computed(
    () =>
      isCash.value &&
      !isEmpty.value &&
      parsedAmountGiven.value > 0 &&
      parsedAmountGiven.value < total.value,
  );
  const isYapeInsufficient = computed(
    () =>
      isYape.value &&
      !isEmpty.value &&
      parsedYapeAmount.value > 0 &&
      parsedYapeAmount.value < total.value,
  );

  // ¿Se puede cobrar? Reglas por método (prevención de errores en caja).
  const canComplete = computed(() => {
    if (isEmpty.value || total.value <= 0) return false;
    if (isCash.value) return parsedAmountGiven.value >= total.value;
    if (isYape.value)
      return (
        yapeOperation.value.trim().length > 0 &&
        parsedYapeAmount.value >= total.value
      );
    return true; // Tarjeta: directo
  });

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

  // Al cambiar de método, limpia los montos del método anterior.
  watch(paymentMethod, () => {
    amountGiven.value = "";
    yapeOperation.value = "";
    yapeAmount.value = "";
  });

  /** Reinicia solo los campos de cobro (método y montos). */
  function resetPayment() {
    paymentMethod.value = "EFECTIVO";
    amountGiven.value = "";
    yapeOperation.value = "";
    yapeAmount.value = "";
  }

  function clear() {
    items.value = [];
    customerName.value = "";
    customerDocument.value = "";
    documentType.value = "DNI";
    resetPayment();
    // Nueva venta = nueva clave de idempotencia.
    idempotencyKey.value = makeIdempotencyKey();
  }

  return {
    items,
    customerName,
    documentType,
    customerDocument,
    paymentMethod,
    amountGiven,
    yapeOperation,
    yapeAmount,
    idempotencyKey,
    totalItems,
    total,
    isEmpty,
    isCash,
    isYape,
    change,
    missingAmount,
    isCashInsufficient,
    isYapeInsufficient,
    canComplete,
    addProduct,
    setQuantity,
    increment,
    decrement,
    removeItem,
    resetPayment,
    clear,
  };
});
