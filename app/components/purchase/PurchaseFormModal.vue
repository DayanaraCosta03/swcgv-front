<script setup lang="ts">
import { PackagePlusIcon, PlusIcon, XIcon } from "@lucide/vue";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import ProductFormModal from "@/components/inventory/ProductFormModal.vue";
import { API_URL } from "~/constants/api";
import type { CreatePurchasePayload } from "~/types/purchase";
import type { SupplierListResponse } from "~/types/supplier";

/**
 * Registrar una compra a un proveedor (POST /purchases, solo admin). Suma stock
 * y actualiza el costo de cada producto en el back. Permite crear un producto
 * nuevo en línea reutilizando el `ProductFormModal` del inventario.
 */
const emit = defineEmits<{ saved: [] }>();
const open = defineModel<boolean>("open", { default: false });

const purchases = usePurchasesStore();
const products = useProductsStore();
const toast = useToast();
const token = useCookie<string | null>("auth_token");

interface DraftItem {
  productId: number;
  name: string;
  quantity: number;
  unitCost: number;
  subtotal: number;
}

const supplierId = ref<string>("");
const suppliers = ref<SupplierListResponse["items"]>([]);
const draftItems = ref<DraftItem[]>([]);

const selectedProduct = ref<string>("");
const quantity = ref<string>("");
const unitCost = ref<string>("");

const productModalOpen = ref(false);

const total = computed(() =>
  draftItems.value.reduce((sum, i) => sum + i.subtotal, 0),
);

const money = (value: number) => `S/ ${value.toFixed(2)}`;

async function loadSuppliers() {
  try {
    const res = await $fetch<SupplierListResponse>(`${API_URL}/suppliers`, {
      query: { page: 1, limit: 1000 },
      headers: token.value ? { Authorization: `Bearer ${token.value}` } : {},
    });
    suppliers.value = res.items;
  } catch {
    toast.add({ title: "No se pudieron cargar los proveedores", color: "error" });
  }
}

function loadProducts() {
  return products.fetchAll({ sortBy: "name", order: "ASC", page: 1, limit: 1000 });
}

watch(open, (isOpen) => {
  if (!isOpen) return;
  purchases.error = null;
  supplierId.value = "";
  draftItems.value = [];
  selectedProduct.value = "";
  quantity.value = "";
  unitCost.value = "";
  loadSuppliers();
  if (products.items.length === 0) loadProducts();
});

// Al elegir un producto, propone su costo actual como costo de compra.
watch(selectedProduct, (value) => {
  const product = products.items.find((p) => String(p.id) === value);
  unitCost.value = product?.cost != null ? String(Number(product.cost)) : "";
});

function addItem() {
  const product = products.items.find((p) => String(p.id) === selectedProduct.value);
  const qty = Number(quantity.value);
  const cost = Number(unitCost.value);
  if (!product || !Number.isInteger(qty) || qty <= 0 || Number.isNaN(cost) || cost < 0) {
    toast.add({ title: "Elige un producto, cantidad (entera) y costo válidos", color: "warning" });
    return;
  }
  const existing = draftItems.value.find((i) => i.productId === product.id);
  if (existing) {
    existing.quantity += qty;
    existing.unitCost = cost;
    existing.subtotal = existing.quantity * cost;
  } else {
    draftItems.value.push({
      productId: product.id,
      name: product.name,
      quantity: qty,
      unitCost: cost,
      subtotal: qty * cost,
    });
  }
  selectedProduct.value = "";
  quantity.value = "";
  unitCost.value = "";
}

function removeItem(index: number) {
  draftItems.value.splice(index, 1);
}

async function onProductCreated() {
  await loadProducts();
  toast.add({ title: "Producto creado. Selecciónalo de la lista.", color: "success" });
}

async function submit() {
  if (!supplierId.value || draftItems.value.length === 0) {
    toast.add({ title: "Selecciona un proveedor y agrega al menos un producto", color: "warning" });
    return;
  }
  const payload: CreatePurchasePayload = {
    supplierId: Number(supplierId.value),
    items: draftItems.value.map((i) => ({
      productId: i.productId,
      quantity: i.quantity,
      unitCost: i.unitCost,
    })),
  };
  const purchase = await purchases.create(payload);
  if (!purchase) {
    toast.add({ title: purchases.error ?? "No se pudo registrar la compra", color: "error" });
    return;
  }
  toast.add({ title: "Compra registrada. Stock y costos actualizados.", color: "success" });
  open.value = false;
  emit("saved");
}
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="max-h-[90vh] gap-4 overflow-y-auto sm:max-w-xl">
      <DialogHeader>
        <DialogTitle>Registrar nueva compra</DialogTitle>
        <DialogDescription>
          Al confirmar, se suma el stock y se actualiza el costo de cada producto.
        </DialogDescription>
      </DialogHeader>

      <div class="space-y-4">
        <!-- Proveedor -->
        <div class="space-y-2">
          <Label for="pf-supplier">Proveedor *</Label>
          <Select v-model="supplierId">
            <SelectTrigger id="pf-supplier" class="w-full">
              <SelectValue placeholder="Selecciona un proveedor" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem v-for="s in suppliers" :key="s.id" :value="String(s.id)">
                {{ s.name }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <!-- Agregar productos -->
        <div class="space-y-3 rounded-lg bg-muted/40 p-4">
          <div class="flex items-center justify-between">
            <Label>Agregar productos</Label>
            <Button variant="outline" size="sm" @click="productModalOpen = true">
              <PackagePlusIcon class="mr-1 size-3.5" />
              Nuevo producto
            </Button>
          </div>
          <div class="flex flex-col gap-2 sm:flex-row">
            <Select v-model="selectedProduct">
              <SelectTrigger class="flex-1">
                <SelectValue placeholder="Selecciona producto" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem v-for="p in products.items" :key="p.id" :value="String(p.id)">
                  {{ p.name }}
                </SelectItem>
              </SelectContent>
            </Select>
            <Input
              v-model="quantity"
              type="number"
              min="1"
              placeholder="Cant."
              class="w-full sm:w-24"
              aria-label="Cantidad"
            />
            <Input
              v-model="unitCost"
              type="number"
              min="0"
              step="0.01"
              placeholder="Costo"
              class="w-full sm:w-28"
              aria-label="Costo unitario"
            />
            <Button variant="outline" class="shrink-0" aria-label="Agregar ítem" @click="addItem">
              <PlusIcon class="size-4" />
            </Button>
          </div>
        </div>

        <!-- Ítems de la compra -->
        <div v-if="draftItems.length > 0" class="space-y-2">
          <Label>Productos a comprar</Label>
          <div
            v-for="(item, index) in draftItems"
            :key="item.productId"
            class="flex items-center justify-between gap-2 rounded-lg border bg-card p-3"
          >
            <div class="min-w-0">
              <p class="truncate text-sm font-medium">{{ item.name }}</p>
              <p class="text-xs text-muted-foreground">
                {{ item.quantity }} uds. × {{ money(item.unitCost) }}
              </p>
            </div>
            <div class="flex shrink-0 items-center gap-2">
              <span class="text-sm font-bold text-purple-600">{{ money(item.subtotal) }}</span>
              <Button variant="ghost" size="sm" aria-label="Quitar" @click="removeItem(index)">
                <XIcon class="size-4 text-destructive" />
              </Button>
            </div>
          </div>
          <div class="flex items-center justify-between rounded-lg bg-purple-50 p-3 dark:bg-purple-950/30">
            <span class="text-sm font-semibold">Total</span>
            <span class="text-xl font-bold text-purple-600">{{ money(total) }}</span>
          </div>
        </div>

        <p v-if="purchases.error" class="text-sm text-destructive" role="alert">
          {{ purchases.error }}
        </p>
      </div>

      <DialogFooter>
        <Button variant="outline" :disabled="purchases.submitting" @click="open = false">
          Cancelar
        </Button>
        <Button :disabled="purchases.submitting" @click="submit">
          {{ purchases.submitting ? "Registrando…" : "Registrar compra" }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>

  <!-- Alta de producto en línea (reusa el modal del inventario) -->
  <ProductFormModal v-model:open="productModalOpen" @saved="onProductCreated" />
</template>
