<script setup lang="ts">
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  type ChartOptions,
  Legend,
  LinearScale,
  Tooltip,
  type TooltipItem,
} from "chart.js";
import { Bar, Doughnut } from "vue-chartjs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PAYMENT_METHOD_LABELS, type PaymentMethod } from "~/types/sale";

/**
 * Gráficos financieros del dashboard (solo admin): ingresos de los últimos 7
 * días (serie única) e ingresos por método de pago (categórico). La paleta
 * categórica está validada con el script de la skill dataviz (CVD/contraste OK).
 */
const props = defineProps<{
  sevenDay: { labels: string[]; values: number[] };
  payments: { method: PaymentMethod; revenue: number }[];
}>();

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);

// Paleta categórica validada (modo claro; la app está forzada a claro).
const CATEGORICAL = ["#16A34A", "#2563EB", "#D97706", "#7C3AED", "#0891B2"];
const soles = (value: number) => `S/ ${Number(value).toFixed(2)}`;

const sevenDayData = computed(() => ({
  labels: props.sevenDay.labels,
  datasets: [
    {
      label: "Ingresos (S/)",
      data: props.sevenDay.values,
      backgroundColor: "#16A34A",
      borderRadius: 4,
      // Barras finas con separación entre columnas.
      categoryPercentage: 0.6,
      barPercentage: 0.7,
    },
  ],
}));

const paymentData = computed(() => ({
  labels: props.payments.map((p) => PAYMENT_METHOD_LABELS[p.method] ?? p.method),
  datasets: [
    {
      data: props.payments.map((p) => p.revenue),
      backgroundColor: CATEGORICAL.slice(0, props.payments.length),
      // Anillo de 2px del color de la superficie entre segmentos.
      borderColor: "#fcfcfb",
      borderWidth: 2,
    },
  ],
}));

const barOptions: ChartOptions<"bar"> = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      callbacks: {
        label: (ctx: TooltipItem<"bar">) => soles(ctx.parsed.y ?? 0),
      },
    },
  },
  scales: {
    y: { ticks: { callback: (v) => `S/ ${v}` } },
    x: { grid: { display: false } },
  },
};

const doughnutOptions: ChartOptions<"doughnut"> = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { position: "bottom" },
    tooltip: {
      callbacks: {
        label: (ctx: TooltipItem<"doughnut">) => `${ctx.label}: ${soles(ctx.parsed)}`,
      },
    },
  },
};
</script>

<template>
  <div class="grid gap-4 lg:grid-cols-3">
    <Card class="lg:col-span-2">
      <CardHeader>
        <CardTitle class="text-base sm:text-lg">Ventas — últimos 7 días</CardTitle>
        <CardDescription>Evolución de ingresos diarios.</CardDescription>
      </CardHeader>
      <CardContent>
        <div class="h-64">
          <ClientOnly>
            <Bar
              :data="sevenDayData"
              :options="barOptions"
              aria-label="Gráfico de barras de ingresos de los últimos 7 días"
            />
          </ClientOnly>
        </div>
      </CardContent>
    </Card>

    <Card>
      <CardHeader>
        <CardTitle class="text-base sm:text-lg">Ingresos por método de pago</CardTitle>
        <CardDescription>Distribución histórica.</CardDescription>
      </CardHeader>
      <CardContent>
        <div class="h-64">
          <ClientOnly>
            <Doughnut
              v-if="payments.length"
              :data="paymentData"
              :options="doughnutOptions"
              aria-label="Gráfico de anillo de ingresos por método de pago"
            />
            <p v-else class="pt-24 text-center text-sm text-muted-foreground">
              Sin datos de ventas todavía.
            </p>
          </ClientOnly>
        </div>
      </CardContent>
    </Card>
  </div>
</template>
