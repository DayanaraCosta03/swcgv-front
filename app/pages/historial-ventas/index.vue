<script setup lang="ts">
import {
  DownloadIcon,
  EyeIcon,
  FileSpreadsheetIcon,
  ReceiptIcon,
  SearchIcon,
  Trash2Icon,
} from "@lucide/vue";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import SaleDetailDialog from "@/components/sales/SaleDetailDialog.vue";
import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_METHOD_OPTIONS,
  type PaymentMethod,
  type Sale,
} from "~/types/sale";

definePageMeta({ layout: "private" });

const sales = useSalesStore();
const toast = useToast();
const { exportTablePdf } = usePdf();
const { exportTableExcel } = useExcel();

const items = ref<Sale[]>([]);
const loading = ref(true);

// --- Filtros ---
const startDate = ref("");
const endDate = ref("");
const search = ref("");
const method = ref<"all" | PaymentMethod>("all");
const page = ref(1);
const pageSize = 10;

async function load() {
  loading.value = true;
  try {
    const res = await sales.fetchAll({
      startDate: startDate.value || undefined,
      endDate: endDate.value || undefined,
    });
    items.value = res.items;
  } catch {
    toast.add({ title: "No se pudo cargar el historial de ventas", color: "error" });
  } finally {
    loading.value = false;
  }
}

// El rango de fechas se filtra en el back; recargamos al cambiarlo.
watch([startDate, endDate], () => {
  page.value = 1;
  load();
});
// El texto y el método se filtran en cliente.
watch([search, method], () => {
  page.value = 1;
});

onMounted(load);

// --- Filtrado en cliente (texto + método) ---
const filtered = computed(() => {
  const term = search.value.trim().toLowerCase();
  return items.value.filter((s) => {
    const matchesMethod = method.value === "all" || s.paymentMethod === method.value;
    const matchesTerm =
      !term ||
      String(s.id).includes(term) ||
      (s.client?.name?.toLowerCase().includes(term) ?? false) ||
      (s.client?.dni?.toLowerCase().includes(term) ?? false);
    return matchesMethod && matchesTerm;
  });
});

const pageCount = computed(() => Math.max(1, Math.ceil(filtered.value.length / pageSize)));
const paged = computed(() =>
  filtered.value.slice((page.value - 1) * pageSize, page.value * pageSize),
);

// --- Métricas ---
const totalRevenue = computed(() =>
  items.value.reduce((sum, s) => sum + Number(s.totalAmount), 0),
);
const today = new Date().toISOString().slice(0, 10);
const todayRevenue = computed(() =>
  items.value
    .filter((s) => s.saleDate.slice(0, 10) === today)
    .reduce((sum, s) => sum + Number(s.totalAmount), 0),
);

const auth = useAuthStore();

// --- Detalle ---
const detailOpen = ref(false);
const selectedId = ref<number | null>(null);
function openDetail(sale: Sale) {
  selectedId.value = sale.id;
  detailOpen.value = true;
}

// --- Anular venta ---
const cancelOpen = ref(false);
const saleToCancel = ref<number | null>(null);
const cancelling = ref(false);

function askCancelSale(id: number) {
  saleToCancel.value = id;
  cancelOpen.value = true;
}

async function confirmCancelSale() {
  if (!saleToCancel.value) return;
  cancelling.value = true;
  try {
    await sales.remove(saleToCancel.value);
    toast.add({ title: "Venta anulada correctamente", color: "success" });
    cancelOpen.value = false;
    await load();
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

// --- Helpers ---
const money = (value: string | number) => `S/ ${Number(value).toFixed(2)}`;
const dateTime = (value: string) =>
  new Date(value).toLocaleString("es-PE", { dateStyle: "short", timeStyle: "short" });

// --- Export (composables existentes, sin modificarlos) ---
function exportRows() {
  return filtered.value.map((s) => ({
    "N°": s.id,
    Fecha: dateTime(s.saleDate),
    Cliente: s.client?.name ?? "Cliente varios",
    Documento: s.client?.dni ?? "",
    Método: PAYMENT_METHOD_LABELS[s.paymentMethod],
    Total: Number(s.totalAmount),
  }));
}
function toExcel() {
  if (filtered.value.length === 0) {
    toast.add({ title: "No hay ventas para exportar", color: "warning" });
    return;
  }
  exportTableExcel("historial-ventas.xlsx", exportRows(), "Ventas");
}
function toPdf() {
  if (filtered.value.length === 0) {
    toast.add({ title: "No hay ventas para exportar", color: "warning" });
    return;
  }
  const head = ["N°", "Fecha", "Cliente", "Método", "Total"];
  const rows = filtered.value.map((s) => [
    s.id,
    dateTime(s.saleDate),
    s.client?.name ?? "Cliente varios",
    PAYMENT_METHOD_LABELS[s.paymentMethod],
    money(s.totalAmount),
  ]);
  exportTablePdf("Historial de ventas", head, rows, "historial-ventas.pdf");
}
</script>

<template>
  <div class="space-y-6">
    <div>
      <h1 class="text-2xl font-bold sm:text-3xl">Historial de Ventas</h1>
      <p class="text-sm text-muted-foreground">Consulta todas las ventas realizadas.</p>
    </div>

    <!-- Métricas -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <Card>
        <CardContent class="flex items-center gap-3 p-4">
          <div class="flex size-11 items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
            <ReceiptIcon class="size-5" />
          </div>
          <div>
            <p class="text-xs text-muted-foreground">Total de ventas</p>
            <p class="text-2xl font-bold">{{ items.length }}</p>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardContent class="p-4">
          <p class="text-xs text-muted-foreground">Ingresos (rango)</p>
          <p class="text-2xl font-bold text-primary">{{ money(totalRevenue) }}</p>
        </CardContent>
      </Card>
      <Card>
        <CardContent class="p-4">
          <p class="text-xs text-muted-foreground">Ventas de hoy</p>
          <p class="text-2xl font-bold text-purple-600">{{ money(todayRevenue) }}</p>
        </CardContent>
      </Card>
    </div>

    <!-- Filtros + export -->
    <Card>
      <CardContent class="flex flex-col gap-3 p-4 lg:flex-row lg:items-end lg:justify-between">
        <div class="flex flex-1 flex-col gap-3 sm:flex-row sm:items-end">
          <div class="relative flex-1">
            <SearchIcon class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              v-model="search"
              placeholder="Buscar por N°, cliente o documento…"
              class="pl-9"
              aria-label="Buscar ventas"
            />
          </div>
          <Select v-model="method">
            <SelectTrigger class="w-full sm:w-44" aria-label="Filtrar por método de pago">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos los métodos</SelectItem>
              <SelectItem v-for="opt in PAYMENT_METHOD_OPTIONS" :key="opt.value" :value="opt.value">
                {{ opt.label }}
              </SelectItem>
            </SelectContent>
          </Select>
          <div class="flex flex-col gap-1">
            <label for="hv-desde" class="text-xs text-muted-foreground">Desde</label>
            <Input id="hv-desde" v-model="startDate" type="date" class="w-40" />
          </div>
          <div class="flex flex-col gap-1">
            <label for="hv-hasta" class="text-xs text-muted-foreground">Hasta</label>
            <Input id="hv-hasta" v-model="endDate" type="date" class="w-40" />
          </div>
        </div>
        <div class="flex gap-2">
          <Button variant="outline" @click="toExcel">
            <FileSpreadsheetIcon class="mr-2 size-4" />
            Excel
          </Button>
          <Button variant="outline" @click="toPdf">
            <DownloadIcon class="mr-2 size-4" />
            PDF
          </Button>
        </div>
      </CardContent>
    </Card>

    <!-- Tabla -->
    <Card>
      <CardContent class="p-0">
        <div class="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>N°</TableHead>
                <TableHead>Fecha</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>Ítems</TableHead>
                <TableHead>Pago</TableHead>
                <TableHead class="text-right">Total</TableHead>
                <TableHead class="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableEmpty v-if="loading" :colspan="7">Cargando ventas…</TableEmpty>
              <TableEmpty v-else-if="filtered.length === 0" :colspan="7">
                No se encontraron ventas.
              </TableEmpty>
              <TableRow v-for="sale in paged" v-else :key="sale.id">
                <TableCell class="font-medium">#{{ sale.id }}</TableCell>
                <TableCell class="whitespace-nowrap text-sm">{{ dateTime(sale.saleDate) }}</TableCell>
                <TableCell>{{ sale.client?.name ?? "Cliente varios" }}</TableCell>
                <TableCell class="text-sm text-muted-foreground">
                  {{ sale.saleItems?.length ?? "—" }}
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{{ PAYMENT_METHOD_LABELS[sale.paymentMethod] }}</Badge>
                </TableCell>
                <TableCell class="text-right font-bold text-primary">{{ money(sale.totalAmount) }}</TableCell>
                <TableCell class="text-right">
                  <div class="flex justify-end gap-1">
                    <Button variant="ghost" size="sm" :aria-label="'Ver detalle de venta #' + sale.id" @click="openDetail(sale)">
                      <EyeIcon class="size-4" aria-hidden="true" />
                    </Button>
                    <Button
                      v-if="auth.isAdmin"
                      variant="ghost"
                      size="sm"
                      :aria-label="'Anular venta #' + sale.id"
                      class="text-destructive hover:bg-destructive/10"
                      @click="askCancelSale(sale.id)"
                    >
                      <Trash2Icon class="size-4" aria-hidden="true" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>

        <!-- Paginación -->
        <div v-if="pageCount > 1" class="flex items-center justify-between border-t p-3 text-sm">
          <span class="text-muted-foreground">
            Página {{ page }} de {{ pageCount }} · {{ filtered.length }} ventas
          </span>
          <div class="flex gap-2">
            <Button variant="outline" size="sm" :disabled="page <= 1" @click="page--">
              Anterior
            </Button>
            <Button variant="outline" size="sm" :disabled="page >= pageCount" @click="page++">
              Siguiente
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>

    <SaleDetailDialog v-model:open="detailOpen" :sale-id="selectedId" @cancelled="load" />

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
        <span class="font-semibold text-foreground">#{{ saleToCancel }}</span>?
        Esta acción devolverá el stock de los productos al inventario y no se puede deshacer.
      </p>
    </CommonConfirmDialog>
  </div>
</template>
