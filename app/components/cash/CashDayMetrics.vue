<script setup lang="ts">
import {
  BanknoteIcon,
  CreditCardIcon,
  SmartphoneIcon,
  TrendingUpIcon,
} from "@lucide/vue";
import { Card, CardContent } from "@/components/ui/card";
import type { CashDaySummary } from "~/types/cash-register";

/**
 * Cuerpo de la caja abierta (diseño Figma): montos de apertura y resumen de
 * ventas del día por método de pago. Datos calculados en el store cashRegister.
 */
defineProps<{
  initialAmount: number;
  expectedCash: number;
  summary: CashDaySummary;
}>();

const money = (value: number) => `S/ ${value.toFixed(2)}`;
</script>

<template>
  <div class="space-y-6">
    <!-- Montos de apertura -->
    <div class="grid gap-4 sm:grid-cols-2">
      <div class="rounded-lg border bg-blue-50 p-4 dark:bg-blue-950/40">
        <p class="mb-1 text-sm text-muted-foreground">Monto inicial</p>
        <p class="text-2xl font-bold text-blue-600 dark:text-blue-300">
          {{ money(initialAmount) }}
        </p>
      </div>
      <div class="rounded-lg border bg-primary/5 p-4">
        <p class="mb-1 text-sm text-muted-foreground">Efectivo esperado</p>
        <p class="text-2xl font-bold text-primary">{{ money(expectedCash) }}</p>
      </div>
    </div>

    <!-- Resumen de ventas del día -->
    <div>
      <h3 class="mb-3 text-sm font-semibold sm:text-base">
        Resumen de ventas del día
      </h3>
      <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card>
          <CardContent class="p-4">
            <p class="mb-2 text-xs font-medium text-muted-foreground">
              Total ventas
            </p>
            <div class="flex items-center gap-2">
              <TrendingUpIcon class="size-4 shrink-0 text-purple-600" />
              <span class="text-xl font-bold">{{ money(summary.totalSales) }}</span>
            </div>
            <p class="mt-1 text-xs text-muted-foreground">
              {{ summary.count }} transacciones
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent class="p-4">
            <p class="mb-2 text-xs font-medium text-muted-foreground">Efectivo</p>
            <div class="flex items-center gap-2">
              <BanknoteIcon class="size-4 shrink-0 text-primary" />
              <span class="text-xl font-bold">{{ money(summary.totalCash) }}</span>
            </div>
            <p class="mt-1 text-xs text-muted-foreground">
              {{ summary.cashCount }} ventas
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent class="p-4">
            <p class="mb-2 text-xs font-medium text-muted-foreground">Tarjeta</p>
            <div class="flex items-center gap-2">
              <CreditCardIcon class="size-4 shrink-0 text-blue-600" />
              <span class="text-xl font-bold">{{ money(summary.totalCard) }}</span>
            </div>
            <p class="mt-1 text-xs text-muted-foreground">
              {{ summary.cardCount }} ventas
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent class="p-4">
            <p class="mb-2 text-xs font-medium text-muted-foreground">Yape</p>
            <div class="flex items-center gap-2">
              <SmartphoneIcon class="size-4 shrink-0 text-orange-600" />
              <span class="text-xl font-bold">{{ money(summary.totalYape) }}</span>
            </div>
            <p class="mt-1 text-xs text-muted-foreground">
              {{ summary.yapeCount }} ventas
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  </div>
</template>
