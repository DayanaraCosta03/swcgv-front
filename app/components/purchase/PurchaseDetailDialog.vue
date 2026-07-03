<script setup lang="ts">
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { Purchase } from "~/types/purchase";

/** Detalle de una compra (GET /purchases/:id): proveedor + ítems. Solo lectura. */
const props = defineProps<{ purchaseId: number | null }>();
const open = defineModel<boolean>("open", { default: false });

const purchases = usePurchasesStore();
const toast = useToast();

const purchase = ref<Purchase | null>(null);
const loading = ref(false);

watch(open, async (isOpen) => {
  if (!isOpen || !props.purchaseId) return;
  loading.value = true;
  purchase.value = null;
  try {
    purchase.value = await purchases.fetchOne(props.purchaseId);
  } catch {
    toast.add({ title: "No se pudo cargar el detalle de la compra", color: "error" });
  } finally {
    loading.value = false;
  }
});

const money = (value: string | number) => `S/ ${Number(value).toFixed(2)}`;
const dateOnly = (value: string) =>
  new Date(value).toLocaleDateString("es-PE", { dateStyle: "medium" });
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="max-h-[90vh] gap-4 overflow-y-auto sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>Detalle de compra #{{ purchaseId }}</DialogTitle>
      </DialogHeader>

      <p v-if="loading" class="py-8 text-center text-sm text-muted-foreground">
        Cargando detalle…
      </p>

      <div v-else-if="purchase" class="space-y-4">
        <div class="grid grid-cols-2 gap-4 rounded-lg bg-muted/40 p-4">
          <div>
            <p class="text-xs text-muted-foreground">Fecha</p>
            <p class="text-sm font-semibold">{{ dateOnly(purchase.date) }}</p>
          </div>
          <div>
            <p class="text-xs text-muted-foreground">Proveedor</p>
            <p class="text-sm font-semibold">{{ purchase.supplier?.name ?? "—" }}</p>
          </div>
        </div>

        <div>
          <h3 class="mb-2 text-sm font-semibold">Productos comprados</h3>
          <div class="space-y-2">
            <div
              v-for="item in purchase.purchaseItems"
              :key="item.id"
              class="flex items-center justify-between rounded-lg bg-muted/40 p-3"
            >
              <div class="min-w-0">
                <p class="truncate text-sm font-medium">
                  {{ item.product?.name ?? "Producto" }}
                </p>
                <p class="text-xs text-muted-foreground">
                  {{ item.quantity }} uds. × {{ money(item.unitPrice) }}
                </p>
              </div>
              <p class="shrink-0 text-sm font-bold text-purple-600">
                {{ money(item.totalPrice) }}
              </p>
            </div>
          </div>
        </div>

        <div class="flex items-center justify-between rounded-lg bg-purple-50 p-4 dark:bg-purple-950/30">
          <span class="text-sm font-semibold">Total de la compra</span>
          <span class="text-2xl font-bold text-purple-600">{{ money(purchase.total) }}</span>
        </div>

        <div class="flex justify-end">
          <Button variant="outline" @click="open = false">Cerrar</Button>
        </div>
      </div>

      <p v-else class="py-8 text-center text-sm text-muted-foreground">
        No se pudo cargar el detalle.
      </p>
    </DialogContent>
  </Dialog>
</template>
