<script setup lang="ts">
import {
  AlertCircleIcon,
  BanknoteIcon,
  MinusIcon,
  PlusIcon,
  Trash2Icon,
  UserIcon,
  XCircleIcon,
} from "@lucide/vue";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { TicketData } from "./PosTicket.vue";
import type { CreateSalePayload } from "~/types/sale";

const emit = defineEmits<{ sold: [ticket: TicketData] }>();

const cart = useCartStore();
const sales = useSalesStore();
const config = useConfigStore();
const auth = useAuthStore();
const toast = useToast();

const clearOpen = ref(false);

const formatMoney = (n: number) => `S/ ${n.toFixed(2)}`;

const onIncrement = (productId: number) => {
  if (!cart.increment(productId)) {
    toast.add({ title: "No hay suficiente stock disponible", color: "warning" });
  }
};

const confirmClear = () => {
  cart.clear();
  clearOpen.value = false;
  toast.add({ title: "Carrito vaciado", color: "info" });
};

// Teclado sobre una fila del carrito: +/- cantidad, Supr/Backspace quita.
const onRowKeydown = (event: KeyboardEvent, productId: number) => {
  if (event.key === "+" || event.key === "ArrowUp") {
    event.preventDefault();
    onIncrement(productId);
  } else if (event.key === "-" || event.key === "ArrowDown") {
    event.preventDefault();
    cart.decrement(productId);
  } else if (event.key === "Delete" || event.key === "Backspace") {
    event.preventDefault();
    cart.removeItem(productId);
  }
};

/** Registra la venta contra la API y, si tiene éxito, emite el ticket. */
async function processSale() {
  if (!cart.canComplete || sales.submitting) return;

  const name = cart.customerName.trim();
  const document = cart.customerDocument.trim();

  const payload: CreateSalePayload = {
    paymentMethod: cart.paymentMethod,
    documentType: "TICKET",
    idempotencyKey: cart.idempotencyKey,
    items: cart.items.map((i) => ({
      productId: i.productId,
      quantity: i.quantity,
    })),
    ...(name
      ? {
          customer: {
            name,
            ...(document
              ? { document, documentType: cart.documentType }
              : {}),
          },
        }
      : {}),
    ...(cart.isYape ? { yapeOperation: cart.yapeOperation.trim() } : {}),
  };

  const sale = await sales.create(payload);
  if (!sale) {
    toast.add({ title: sales.error ?? "No se pudo registrar la venta", color: "error" });
    return;
  }

  // Snapshot del ticket ANTES de vaciar el carrito.
  const ticket: TicketData = {
    saleId: sale.id,
    dateTime: new Date().toLocaleString("es-PE", {
      dateStyle: "short",
      timeStyle: "short",
    }),
    sellerName: auth.user?.name ?? "Vendedor",
    businessName: config.config?.businessName ?? "Vivero",
    ruc: config.config?.ruc,
    phone: config.config?.phone,
    address: config.config?.address,
    ...(name ? { customerName: name } : {}),
    ...(document
      ? { customerDocument: document, documentType: cart.documentType }
      : {}),
    items: cart.items.map((i) => ({
      name: i.name,
      quantity: i.quantity,
      unitPrice: i.price,
      subtotal: i.price * i.quantity,
    })),
    total: cart.total,
    paymentMethod: cart.paymentMethod,
    ...(cart.isYape ? { yapeOperation: cart.yapeOperation.trim() } : {}),
    ...(cart.isCash
      ? { amountGiven: Number(cart.amountGiven) || 0, change: cart.change }
      : {}),
  };

  toast.add({ title: "Venta registrada exitosamente", color: "success" });
  emit("sold", ticket);
  cart.clear(); // nueva venta = nueva idempotencyKey
}

// F9 cobra desde cualquier parte del POS.
const onKeydown = (event: KeyboardEvent) => {
  if (event.key === "F9") {
    event.preventDefault();
    processSale();
  }
};
onMounted(() => window.addEventListener("keydown", onKeydown));
onUnmounted(() => window.removeEventListener("keydown", onKeydown));

defineExpose({ processSale });
</script>

<template>
  <div class="space-y-4">
    <!-- Ítems -->
    <ul class="max-h-64 space-y-2 overflow-y-auto" aria-label="Productos en el carrito">
      <li
        v-for="item in cart.items"
        :key="item.productId"
        tabindex="0"
        class="rounded-lg bg-muted/40 p-3 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        @keydown="onRowKeydown($event, item.productId)"
      >
        <div class="mb-2 flex items-start justify-between gap-2">
          <p class="text-sm font-medium leading-tight">{{ item.name }}</p>
          <Button
            variant="ghost"
            size="icon-sm"
            class="shrink-0 text-destructive"
            :aria-label="`Quitar ${item.name}`"
            @click="cart.removeItem(item.productId)"
          >
            <Trash2Icon />
          </Button>
        </div>
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="icon-sm"
              :aria-label="`Quitar una unidad de ${item.name}`"
              @click="cart.decrement(item.productId)"
            >
              <MinusIcon />
            </Button>
            <span class="w-7 text-center text-sm font-semibold">{{ item.quantity }}</span>
            <Button
              variant="outline"
              size="icon-sm"
              :aria-label="`Agregar una unidad de ${item.name}`"
              @click="onIncrement(item.productId)"
            >
              <PlusIcon />
            </Button>
          </div>
          <span class="text-sm font-bold text-primary">
            {{ formatMoney(item.price * item.quantity) }}
          </span>
        </div>
      </li>
      <li v-if="cart.isEmpty" class="py-6 text-center text-sm text-muted-foreground">
        Carrito vacío
      </li>
    </ul>

    <!-- Vaciar carrito -->
    <button
      v-if="!cart.isEmpty"
      type="button"
      class="flex w-full items-center justify-end gap-1.5 text-xs text-destructive transition-colors hover:opacity-80"
      @click="clearOpen = true"
    >
      <XCircleIcon class="size-3.5" />
      Vaciar carrito
    </button>

    <!-- Cliente (opcional, texto libre como el Figma) -->
    <div class="space-y-3 border-t pt-3">
      <div class="flex items-center gap-2 text-sm font-semibold">
        <UserIcon class="size-4" />
        Cliente (opcional)
      </div>
      <div class="space-y-1">
        <Label for="pos-customer-name" class="sr-only">Nombre del cliente</Label>
        <Input
          id="pos-customer-name"
          v-model="cart.customerName"
          placeholder="Nombre del cliente"
        />
      </div>
      <div class="flex gap-2">
        <Select v-model="cart.documentType">
          <SelectTrigger class="w-24" aria-label="Tipo de documento">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="DNI">DNI</SelectItem>
            <SelectItem value="RUC">RUC</SelectItem>
          </SelectContent>
        </Select>
        <Label for="pos-customer-doc" class="sr-only">Número de documento</Label>
        <Input
          id="pos-customer-doc"
          v-model="cart.customerDocument"
          class="flex-1"
          :placeholder="cart.documentType === 'DNI' ? '12345678' : '20123456789'"
        />
      </div>
    </div>

    <!-- Cobro (método de pago + montos) -->
    <PosPayment />

    <!-- Total -->
    <div class="rounded-lg bg-primary/10 p-4">
      <p class="mb-1 text-sm text-muted-foreground">Total a pagar</p>
      <p class="text-3xl font-bold text-primary">{{ formatMoney(cart.total) }}</p>
    </div>

    <!-- Error de registro con reintento -->
    <div
      v-if="sales.error"
      class="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
      role="alert"
    >
      <AlertCircleIcon class="mt-0.5 size-4 shrink-0" />
      <div class="flex-1">
        <p>{{ sales.error }}</p>
        <button
          type="button"
          class="mt-1 font-semibold underline hover:opacity-80"
          @click="processSale"
        >
          Reintentar
        </button>
      </div>
    </div>

    <!-- Procesar venta -->
    <Button
      class="w-full"
      size="lg"
      :disabled="!cart.canComplete || sales.submitting"
      @click="processSale"
    >
      <BanknoteIcon class="mr-2 size-5" />
      {{ sales.submitting ? "Procesando..." : "Procesar venta (F9)" }}
    </Button>

    <CommonConfirmDialog
      v-model:open="clearOpen"
      title="Vaciar carrito"
      description="Se eliminarán todos los productos, los datos del cliente y las opciones de pago de la venta en curso."
      confirm-label="Vaciar"
      @confirm="confirmClear"
    />
  </div>
</template>
