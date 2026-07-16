<script setup lang="ts">
import { DownloadIcon, PrinterIcon, Trash2Icon } from "@lucide/vue";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import PosTicket, { type TicketData } from "@/components/pos/PosTicket.vue";
import { PAYMENT_METHOD_LABELS, type Sale } from "~/types/sale";

/**
 * Detalle de una venta (GET /sales/:id) con reimpresión del ticket (reutiliza
 * `PosTicket` de F5.2 + el `@media print` de main.css) y descarga en PDF con el
 * composable `usePdf` existente. La venta ya no cambia: es solo lectura.
 */
const props = defineProps<{ saleId: number | null }>();
const open = defineModel<boolean>("open", { default: false });
const emit = defineEmits<{ cancelled: [id: number] }>();

const sales = useSalesStore();
const config = useConfigStore();
const auth = useAuthStore();
const toast = useToast();
const { generateReceiptPdf } = usePdf();

// --- Anular venta ---
const cancelOpen = ref(false);
const cancelling = ref(false);

async function confirmCancelSale() {
  if (!props.saleId) return;
  cancelling.value = true;
  try {
    await sales.remove(props.saleId);
    toast.add({ title: "Venta anulada correctamente", color: "success" });
    cancelOpen.value = false;
    open.value = false;
    emit("cancelled", props.saleId);
  } catch (err: any) {
    toast.add({
      title: "No se pudo anular la venta",
      description: err?.data?.message || "Ocurrió un error inesperado.",
      color: "error",
    });
  } finally {
    cancelling.value = false;
  }
}

const sale = ref<Sale | null>(null);
const loading = ref(false);

watch(open, async (isOpen) => {
  if (!isOpen || !props.saleId) return;
  loading.value = true;
  sale.value = null;
  try {
    if (!config.config) await config.load();
    sale.value = await sales.fetchOne(props.saleId);
  } catch {
    toast.add({ title: "No se pudo cargar el detalle de la venta", color: "error" });
  } finally {
    loading.value = false;
  }
});

const money = (value: string | number) => `S/ ${Number(value).toFixed(2)}`;

const dateTime = (value: string) =>
  new Date(value).toLocaleString("es-PE", {
    dateStyle: "medium",
    timeStyle: "short",
  });

// Construye el ticket imprimible a partir de la venta persistida.
const ticket = computed<TicketData | null>(() => {
  const s = sale.value;
  if (!s) return null;
  return {
    saleId: s.id,
    dateTime: dateTime(s.saleDate),
    sellerName: auth.user?.name ?? "—",
    businessName: config.config?.businessName ?? "Vivero",
    ruc: config.config?.ruc,
    phone: config.config?.phone,
    address: config.config?.address,
    ...(s.client?.name ? { customerName: s.client.name } : {}),
    ...(s.client?.dni ? { customerDocument: s.client.dni } : {}),
    items: (s.saleItems ?? []).map((i) => ({
      name: i.product?.name ?? "Producto",
      quantity: i.quantity,
      unitPrice: Number(i.unitPrice),
      subtotal: Number(i.totalPrice),
    })),
    total: Number(s.totalAmount),
    paymentMethod: s.paymentMethod,
    ...(s.yapeOperation ? { yapeOperation: s.yapeOperation } : {}),
  };
});

function reprint() {
  // El ticket ya está renderizado oculto; el @media print de main.css deja
  // visible solo #pos-ticket-print (funciona con el portal del diálogo).
  window.print();
}

function downloadPdf() {
  if (sale.value) generateReceiptPdf(sale.value);
}
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="max-h-[90vh] gap-4 overflow-y-auto sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>
          Venta #{{ saleId }}
        </DialogTitle>
      </DialogHeader>

      <p v-if="loading" class="py-8 text-center text-sm text-muted-foreground">
        Cargando detalle…
      </p>

      <div v-else-if="sale" class="space-y-4">
        <!-- Cabecera -->
        <div class="grid grid-cols-2 gap-4 rounded-lg bg-muted/40 p-4">
          <div>
            <p class="text-xs text-muted-foreground">Fecha y hora</p>
            <p class="text-sm font-semibold">{{ dateTime(sale.saleDate) }}</p>
          </div>
          <div>
            <p class="text-xs text-muted-foreground">Método de pago</p>
            <Badge variant="outline" class="mt-1">
              {{ PAYMENT_METHOD_LABELS[sale.paymentMethod] }}
            </Badge>
          </div>
          <div>
            <p class="text-xs text-muted-foreground">Cliente</p>
            <p class="text-sm font-semibold">{{ sale.client?.name ?? "Cliente varios" }}</p>
          </div>
          <div v-if="sale.client?.dni">
            <p class="text-xs text-muted-foreground">Documento</p>
            <p class="text-sm font-semibold">{{ sale.client.dni }}</p>
          </div>
        </div>

        <!-- Ítems -->
        <div>
          <h3 class="mb-2 text-sm font-semibold">Productos vendidos</h3>
          <div class="space-y-2">
            <div
              v-for="item in sale.saleItems"
              :key="item.id"
              class="flex items-center justify-between rounded-lg bg-muted/40 p-3"
            >
              <div class="min-w-0">
                <p class="truncate text-sm font-medium">
                  {{ item.product?.name ?? "Producto" }}
                </p>
                <p class="text-xs text-muted-foreground">
                  {{ item.quantity }} × {{ money(item.unitPrice) }}
                </p>
              </div>
              <p class="shrink-0 text-sm font-bold text-primary">
                {{ money(item.totalPrice) }}
              </p>
            </div>
          </div>
        </div>

        <!-- Total -->
        <div class="flex items-center justify-between rounded-lg bg-primary/5 p-4">
          <span class="text-sm font-semibold">Total de la venta</span>
          <span class="text-2xl font-bold text-primary">{{ money(sale.totalAmount) }}</span>
        </div>

        <!-- Acciones -->
        <div class="flex flex-wrap justify-end gap-2">
          <Button
            v-if="auth.isAdmin"
            variant="destructive"
            @click="cancelOpen = true"
          >
            <Trash2Icon class="mr-2 size-4" aria-hidden="true" />
            Anular venta
          </Button>
          <Button variant="outline" @click="open = false">Cerrar</Button>
          <Button variant="outline" @click="downloadPdf">
            <DownloadIcon class="mr-2 size-4" aria-hidden="true" />
            Descargar PDF
          </Button>
          <Button @click="reprint">
            <PrinterIcon class="mr-2 size-4" aria-hidden="true" />
            Reimprimir ticket
          </Button>
        </div>
      </div>

      <p v-else class="py-8 text-center text-sm text-muted-foreground">
        No se pudo cargar el detalle.
      </p>
    </DialogContent>
  </Dialog>

  <!-- Ticket imprimible: oculto en pantalla, visible al imprimir. -->
  <PosTicket
    v-if="ticket"
    :data="ticket"
    class="pointer-events-none fixed -left-[9999px] top-0"
    aria-hidden="true"
  />

  <!-- Confirmación de anulación de venta -->
  <CommonConfirmDialog
    v-model:open="cancelOpen"
    title="Anular venta"
    confirm-label="Anular Venta"
    :loading="cancelling"
    @confirm="confirmCancelSale"
  >
    <p class="text-sm text-muted-foreground">
      ¿Seguro que deseas anular la venta
      <span class="font-semibold text-foreground">#{{ props.saleId }}</span>?
      Esta acción devolverá el stock de los productos al inventario y no se puede deshacer.
    </p>
  </CommonConfirmDialog>
</template>
