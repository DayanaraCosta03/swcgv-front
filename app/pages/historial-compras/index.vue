<script setup lang="ts">
import {
  DownloadIcon,
  EyeIcon,
  FileSpreadsheetIcon,
  PlusIcon,
  SearchIcon,
  ShoppingBagIcon,
  TruckIcon,
} from "@lucide/vue";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import PurchaseDetailDialog from "@/components/purchase/PurchaseDetailDialog.vue";
import PurchaseFormModal from "@/components/purchase/PurchaseFormModal.vue";
import type { Purchase } from "~/types/purchase";

definePageMeta({ layout: "private", middleware: "admin" });

const purchases = usePurchasesStore();
const toast = useToast();
const { exportTablePdf } = usePdf();
const { exportTableExcel } = useExcel();

const items = ref<Purchase[]>([]);
const loading = ref(true);

// --- Filtros ---
const startDate = ref("");
const endDate = ref("");
const search = ref("");
const page = ref(1);
const pageSize = 10;

async function load() {
  loading.value = true;
  try {
    const res = await purchases.fetchAll({
      startDate: startDate.value || undefined,
      endDate: endDate.value || undefined,
    });
    items.value = res.items;
  } catch {
    toast.add({ title: "No se pudo cargar el historial de compras", color: "error" });
  } finally {
    loading.value = false;
  }
}

watch([startDate, endDate], () => {
  page.value = 1;
  load();
});
watch(search, () => {
  page.value = 1;
});

onMounted(load);

const filtered = computed(() => {
  const term = search.value.trim().toLowerCase();
  return items.value.filter(
    (p) => !term || (p.supplier?.name?.toLowerCase().includes(term) ?? false),
  );
});

const pageCount = computed(() => Math.max(1, Math.ceil(filtered.value.length / pageSize)));
const paged = computed(() =>
  filtered.value.slice((page.value - 1) * pageSize, page.value * pageSize),
);

const totalInvestment = computed(() =>
  items.value.reduce((sum, p) => sum + Number(p.total), 0),
);

// --- Diálogos ---
const detailOpen = ref(false);
const selectedId = ref<number | null>(null);
function openDetail(purchase: Purchase) {
  selectedId.value = purchase.id;
  detailOpen.value = true;
}

const formOpen = ref(false);
function onSaved() {
  load();
}

// --- Helpers ---
const money = (value: string | number) => `S/ ${Number(value).toFixed(2)}`;
const dateOnly = (value: string) =>
  new Date(value).toLocaleDateString("es-PE", { dateStyle: "medium" });

// --- Export ---
function toExcel() {
  if (filtered.value.length === 0) {
    toast.add({ title: "No hay compras para exportar", color: "warning" });
    return;
  }
  const rows = filtered.value.map((p) => ({
    "N°": p.id,
    Fecha: dateOnly(p.date),
    Proveedor: p.supplier?.name ?? "",
    Total: Number(p.total),
  }));
  exportTableExcel("historial-compras.xlsx", rows, "Compras");
}
function toPdf() {
  if (filtered.value.length === 0) {
    toast.add({ title: "No hay compras para exportar", color: "warning" });
    return;
  }
  const head = ["N°", "Fecha", "Proveedor", "Total"];
  const rows = filtered.value.map((p) => [
    p.id,
    dateOnly(p.date),
    p.supplier?.name ?? "",
    money(p.total),
  ]);
  exportTablePdf("Historial de compras", head, rows, "historial-compras.pdf");
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 class="text-2xl font-bold sm:text-3xl">Historial de Compras</h1>
        <p class="text-sm text-muted-foreground">Registro de compras a proveedores.</p>
      </div>
      <NuxtLink
        to="/proveedores"
        class="inline-flex items-center gap-1.5 rounded-md border bg-card px-3 py-2 text-sm font-medium hover:bg-accent"
      >
        <TruckIcon class="size-4" />
        Gestionar proveedores
      </NuxtLink>
    </div>

    <!-- Métricas -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <Card>
        <CardContent class="flex items-center gap-3 p-4">
          <div class="flex size-11 items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
            <ShoppingBagIcon class="size-5" />
          </div>
          <div>
            <p class="text-xs text-muted-foreground">Total de compras</p>
            <p class="text-2xl font-bold">{{ items.length }}</p>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardContent class="p-4">
          <p class="text-xs text-muted-foreground">Inversión (rango)</p>
          <p class="text-2xl font-bold text-purple-600">{{ money(totalInvestment) }}</p>
        </CardContent>
      </Card>
    </div>

    <!-- Filtros + acciones -->
    <Card>
      <CardContent class="flex flex-col gap-3 p-4 lg:flex-row lg:items-end lg:justify-between">
        <div class="flex flex-1 flex-col gap-3 sm:flex-row sm:items-end">
          <div class="relative flex-1">
            <SearchIcon class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              v-model="search"
              placeholder="Buscar por proveedor…"
              class="pl-9"
              aria-label="Buscar compras"
            />
          </div>
          <div class="flex flex-col gap-1">
            <label for="hc-desde" class="text-xs text-muted-foreground">Desde</label>
            <Input id="hc-desde" v-model="startDate" type="date" class="w-40" />
          </div>
          <div class="flex flex-col gap-1">
            <label for="hc-hasta" class="text-xs text-muted-foreground">Hasta</label>
            <Input id="hc-hasta" v-model="endDate" type="date" class="w-40" />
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
          <Button @click="formOpen = true">
            <PlusIcon class="mr-2 size-4" />
            Registrar compra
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
                <TableHead>Proveedor</TableHead>
                <TableHead>Productos</TableHead>
                <TableHead class="text-right">Total</TableHead>
                <TableHead class="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableEmpty v-if="loading" :colspan="6">Cargando compras…</TableEmpty>
              <TableEmpty v-else-if="filtered.length === 0" :colspan="6">
                No hay compras registradas.
              </TableEmpty>
              <TableRow v-for="purchase in paged" v-else :key="purchase.id">
                <TableCell class="font-medium">#{{ purchase.id }}</TableCell>
                <TableCell class="whitespace-nowrap text-sm">{{ dateOnly(purchase.date) }}</TableCell>
                <TableCell>{{ purchase.supplier?.name ?? "—" }}</TableCell>
                <TableCell class="text-sm text-muted-foreground">
                  {{ purchase.purchaseItems?.length ?? "—" }}
                </TableCell>
                <TableCell class="text-right font-bold text-purple-600">{{ money(purchase.total) }}</TableCell>
                <TableCell class="text-right">
                  <Button variant="ghost" size="sm" aria-label="Ver detalle" @click="openDetail(purchase)">
                    <EyeIcon class="size-4" />
                  </Button>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>

        <div v-if="pageCount > 1" class="flex items-center justify-between border-t p-3 text-sm">
          <span class="text-muted-foreground">
            Página {{ page }} de {{ pageCount }} · {{ filtered.length }} compras
          </span>
          <div class="flex gap-2">
            <Button variant="outline" size="sm" :disabled="page <= 1" @click="page--">Anterior</Button>
            <Button variant="outline" size="sm" :disabled="page >= pageCount" @click="page++">Siguiente</Button>
          </div>
        </div>
      </CardContent>
    </Card>

    <PurchaseDetailDialog v-model:open="detailOpen" :purchase-id="selectedId" />
    <PurchaseFormModal v-model:open="formOpen" @saved="onSaved" />
  </div>
</template>
