<script setup lang="ts">
import type { Component } from "vue";
import {
  AlertTriangleIcon,
  ArrowRightIcon,
  DownloadIcon,
  FileSpreadsheetIcon,
  PackageIcon,
  ReceiptIcon,
  RotateCwIcon,
  ShoppingCartIcon,
  TrendingUpIcon,
  WalletIcon,
} from "@lucide/vue";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import DashboardStatCard from "@/components/dashboard/DashboardStatCard.vue";
import DashboardCharts from "@/components/dashboard/DashboardCharts.vue";
import { API_URL } from "~/constants/api";
import type { DashboardData } from "~/types/report";
import { PAYMENT_METHOD_LABELS, type Sale } from "~/types/sale";

definePageMeta({ layout: "private" });

const auth = useAuthStore();
const cash = useCashRegisterStore();
const sales = useSalesStore();
const toast = useToast();
const { exportTablePdf } = usePdf();
const { exportTableExcel } = useExcel();
const token = useCookie<string | null>("auth_token");

const isAdmin = computed(() => auth.isAdmin);
const soles = (value: number) => `S/ ${Number(value).toFixed(2)}`;

const report = ref<DashboardData | null>(null);
const recentSales = ref<Sale[]>([]);
const loading = ref(true);
const error = ref(false);

async function load() {
  loading.value = true;
  error.value = false;
  try {
    const [rep, list] = await Promise.all([
      $fetch<DashboardData>(`${API_URL}/reports/dashboard`, {
        headers: token.value ? { Authorization: `Bearer ${token.value}` } : {},
      }),
      sales.fetchAll({ order: "DESC", limit: 1000 }),
    ]);
    report.value = rep;
    recentSales.value = list.items;
  } catch {
    error.value = true;
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  load();
  cash.fetchCurrent(); // banner de caja cerrada (no bloquea el dashboard)
});

// --- KPIs ---
interface Kpi {
  label: string;
  value: string;
  sub?: string;
  icon?: Component;
  iconText?: string;
  iconClass?: string;
}
const kpis = computed<Kpi[]>(() => {
  const r = report.value;
  if (!r) return [];
  return [
    {
      label: "Ventas del día",
      value: isAdmin.value ? soles(r.sales.todayRevenue) : String(r.sales.todayCount),
      sub: isAdmin.value ? `${r.sales.todayCount} transacciones` : "transacciones de hoy",
      iconText: "S/",
      iconClass: "text-primary",
    },
    {
      label: "Productos",
      value: String(r.inventory.total),
      sub: "en inventario",
      icon: PackageIcon,
      iconClass: "text-blue-600",
    },
    {
      label: "Stock bajo",
      value: String(r.inventory.lowStock),
      sub: "requieren reabasto",
      icon: AlertTriangleIcon,
      iconClass: "text-orange-600",
    },
    {
      label: "Total ventas",
      value: String(r.sales.count),
      sub: "ventas históricas",
      icon: TrendingUpIcon,
      iconClass: "text-purple-600",
    },
  ];
});

// --- Serie de 7 días (calculada del historial de ventas, en fecha local) ---
const localKey = (d: Date) => d.toLocaleDateString("en-CA");
const sevenDay = computed(() => {
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - (6 - i));
    return d;
  });
  const totals = new Map<string, number>();
  for (const s of recentSales.value) {
    const k = localKey(new Date(s.saleDate));
    totals.set(k, (totals.get(k) ?? 0) + Number(s.totalAmount));
  }
  return {
    labels: days.map((d) => d.toLocaleDateString("es-PE", { weekday: "short" })),
    values: days.map((d) => totals.get(localKey(d)) ?? 0),
  };
});

const recentFive = computed(() => recentSales.value.slice(0, 5));

const dateTime = (value: string) =>
  new Date(value).toLocaleString("es-PE", { dateStyle: "short", timeStyle: "short" });

// --- Export (solo admin) ---
const summaryRows = computed(() => {
  const r = report.value;
  if (!r) return [];
  return [
    { Indicador: "Ingresos totales", Valor: soles(r.sales.revenue) },
    { Indicador: "Ventas del mes", Valor: `${r.sales.monthCount} (${soles(r.sales.monthRevenue)})` },
    { Indicador: "Ventas de hoy", Valor: `${r.sales.todayCount} (${soles(r.sales.todayRevenue)})` },
    { Indicador: "Ventas históricas", Valor: String(r.sales.count) },
    { Indicador: "Productos en inventario", Valor: String(r.inventory.total) },
    { Indicador: "Stock bajo", Valor: String(r.inventory.lowStock) },
    { Indicador: "Sin stock", Valor: String(r.inventory.outOfStock) },
    ...r.salesByPaymentMethod.map((p) => ({
      Indicador: `Ingresos ${PAYMENT_METHOD_LABELS[p.method] ?? p.method}`,
      Valor: soles(p.revenue),
    })),
  ];
});

function exportExcel() {
  if (summaryRows.value.length === 0) return;
  exportTableExcel("resumen-dashboard.xlsx", summaryRows.value, "Resumen");
}
function exportPdf() {
  if (summaryRows.value.length === 0) return;
  exportTablePdf(
    "Resumen del dashboard",
    ["Indicador", "Valor"],
    summaryRows.value.map((r) => [r.Indicador, r.Valor]),
    "resumen-dashboard.pdf",
  );
}

watchEffect(() => {
  if (error.value) toast.add({ title: "No se pudo cargar el dashboard", color: "error" });
});
</script>

<template>
  <div class="space-y-6">
    <!-- Encabezado -->
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="text-2xl font-bold sm:text-3xl">¡Bienvenido de vuelta!</h1>
        <p class="text-sm text-muted-foreground">
          Aquí está el resumen de tu vivero hoy.
        </p>
      </div>
      <div v-if="isAdmin && report" class="flex gap-2">
        <Button variant="outline" @click="exportExcel">
          <FileSpreadsheetIcon class="mr-2 size-4" />
          Excel
        </Button>
        <Button variant="outline" @click="exportPdf">
          <DownloadIcon class="mr-2 size-4" />
          PDF
        </Button>
      </div>
    </div>

    <!-- Banner: caja cerrada -->
    <Card v-if="!cash.loading && !cash.isOpen" class="border-destructive/30 bg-destructive/5">
      <CardContent class="flex flex-col items-start justify-between gap-3 p-4 sm:flex-row sm:items-center">
        <div class="flex items-center gap-3">
          <WalletIcon class="size-6 shrink-0 text-destructive" />
          <div>
            <p class="font-semibold text-destructive">Caja cerrada</p>
            <p class="text-sm text-muted-foreground">
              Debes abrir la caja para comenzar a registrar ventas.
            </p>
          </div>
        </div>
        <Button class="shrink-0" @click="navigateTo('/caja')">Abrir caja</Button>
      </CardContent>
    </Card>

    <!-- Error -->
    <Card v-if="error" class="border-destructive/30">
      <CardContent class="flex flex-col items-center gap-3 p-8 text-center">
        <p class="text-sm text-muted-foreground">
          No se pudieron cargar los indicadores.
        </p>
        <Button variant="outline" @click="load">
          <RotateCwIcon class="mr-2 size-4" />
          Reintentar
        </Button>
      </CardContent>
    </Card>

    <!-- Skeleton de carga -->
    <template v-else-if="loading">
      <div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div v-for="i in 4" :key="i" class="h-24 animate-pulse rounded-xl border bg-muted/40" />
      </div>
      <div class="h-64 animate-pulse rounded-xl border bg-muted/40" />
    </template>

    <!-- Contenido -->
    <template v-else-if="report">
      <!-- KPIs -->
      <div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <DashboardStatCard
          v-for="kpi in kpis"
          :key="kpi.label"
          :label="kpi.label"
          :value="kpi.value"
          :sub="kpi.sub"
          :icon="kpi.icon"
          :icon-text="kpi.iconText"
          :icon-class="kpi.iconClass"
        />
      </div>

      <!-- Acciones rápidas -->
      <div class="grid gap-4 sm:grid-cols-2">
        <NuxtLink to="/pos" class="outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xl">
          <Card class="border-primary/30 bg-primary/5 transition-shadow hover:shadow-md">
            <CardContent class="flex items-center justify-between p-5">
              <div class="flex items-center gap-3">
                <div class="flex size-11 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <ShoppingCartIcon class="size-5" />
                </div>
                <div>
                  <p class="font-bold">Registrar nueva venta</p>
                  <p class="text-xs text-muted-foreground">Acceso rápido al punto de venta</p>
                </div>
              </div>
              <ArrowRightIcon class="size-5 text-primary" />
            </CardContent>
          </Card>
        </NuxtLink>
        <NuxtLink to="/historial-ventas" class="outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xl">
          <Card class="transition-shadow hover:shadow-md">
            <CardContent class="flex items-center justify-between p-5">
              <div class="flex items-center gap-3">
                <div class="flex size-11 items-center justify-center rounded-lg bg-blue-600 text-white">
                  <TrendingUpIcon class="size-5" />
                </div>
                <div>
                  <p class="font-bold">Ver todas las ventas</p>
                  <p class="text-xs text-muted-foreground">Historial completo de transacciones</p>
                </div>
              </div>
              <ArrowRightIcon class="size-5 text-blue-600" />
            </CardContent>
          </Card>
        </NuxtLink>
      </div>

      <!-- Gráficos financieros (solo admin) -->
      <DashboardCharts
        v-if="isAdmin"
        :seven-day="sevenDay"
        :payments="report.salesByPaymentMethod"
      />

      <!-- Top productos + Alertas de inventario -->
      <div class="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle class="text-base sm:text-lg">Productos más vendidos</CardTitle>
            <CardDescription>Top 5 por cantidad.</CardDescription>
          </CardHeader>
          <CardContent>
            <p v-if="report.topProducts.length === 0" class="py-8 text-center text-sm text-muted-foreground">
              No hay ventas registradas aún.
            </p>
            <ul v-else class="space-y-3">
              <li
                v-for="(p, index) in report.topProducts"
                :key="p.id"
                class="flex items-center justify-between gap-3"
              >
                <div class="flex min-w-0 items-center gap-3">
                  <span class="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                    {{ index + 1 }}
                  </span>
                  <p class="truncate text-sm font-medium">{{ p.name }}</p>
                </div>
                <span class="shrink-0 text-sm text-muted-foreground">{{ p.quantity }} unid.</span>
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle class="text-base sm:text-lg">Alertas de inventario</CardTitle>
            <CardDescription>Productos con stock bajo.</CardDescription>
          </CardHeader>
          <CardContent>
            <p v-if="report.lowStockProducts.length === 0" class="py-8 text-center text-sm text-muted-foreground">
              ✅ Todos los productos tienen stock adecuado.
            </p>
            <ul v-else class="space-y-2">
              <li
                v-for="p in report.lowStockProducts.slice(0, 5)"
                :key="p.id"
                class="flex items-center justify-between gap-2 rounded-lg border border-orange-200 bg-orange-50 p-3 dark:border-orange-900 dark:bg-orange-950/30"
              >
                <div class="min-w-0">
                  <p class="truncate text-sm font-medium">{{ p.name }}</p>
                  <p class="text-xs text-muted-foreground">{{ p.category }}</p>
                </div>
                <span class="shrink-0 text-sm font-bold text-orange-700 dark:text-orange-400">
                  {{ p.status === "SIN_STOCK" ? "Sin stock" : `${p.stock} u.` }}
                </span>
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>

      <!-- Últimas ventas -->
      <Card>
        <CardHeader>
          <CardTitle class="flex items-center gap-2 text-base sm:text-lg">
            <ReceiptIcon class="size-5" />
            Últimas ventas
          </CardTitle>
          <CardDescription>Transacciones más recientes.</CardDescription>
        </CardHeader>
        <CardContent>
          <p v-if="recentFive.length === 0" class="py-8 text-center text-sm text-muted-foreground">
            No hay ventas registradas.
          </p>
          <ul v-else class="space-y-2">
            <li
              v-for="sale in recentFive"
              :key="sale.id"
              class="flex items-center justify-between gap-2 rounded-lg bg-muted/40 p-3"
            >
              <div class="min-w-0">
                <p class="text-sm font-medium">Venta #{{ sale.id }}</p>
                <p class="text-xs text-muted-foreground">
                  {{ dateTime(sale.saleDate) }} · {{ sale.client?.name ?? "Cliente varios" }}
                </p>
              </div>
              <div class="shrink-0 text-right">
                <p class="text-sm font-bold text-primary">{{ soles(Number(sale.totalAmount)) }}</p>
                <Badge variant="outline" class="text-xs">
                  {{ PAYMENT_METHOD_LABELS[sale.paymentMethod] }}
                </Badge>
              </div>
            </li>
          </ul>
        </CardContent>
      </Card>
    </template>
  </div>
</template>
