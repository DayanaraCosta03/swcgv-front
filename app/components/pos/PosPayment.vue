<script setup lang="ts">
import {
  AlertCircleIcon,
  ArrowLeftRightIcon,
  SmartphoneIcon,
} from "@lucide/vue";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PAYMENT_METHOD_LABELS, POS_PAYMENT_METHODS } from "~/types/sale";

/**
 * Sección de cobro inline del carrito (F5.2), fiel al Figma: método de pago +
 * montos. Lee y escribe directamente el store del carrito (singleton).
 */
const cart = useCartStore();

const money = (n: number) => `S/ ${n.toFixed(2)}`;
</script>

<template>
  <div class="space-y-3 border-t pt-3">
    <Label>Método de pago</Label>
    <Select v-model="cart.paymentMethod">
      <SelectTrigger class="w-full" aria-label="Método de pago">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem v-for="m in POS_PAYMENT_METHODS" :key="m" :value="m">
          {{ PAYMENT_METHOD_LABELS[m] }}
        </SelectItem>
      </SelectContent>
    </Select>

    <!-- Efectivo: monto entregado -->
    <div v-if="cart.isCash" class="space-y-1">
      <Label for="pos-amount-given" class="text-sm">Monto entregado (S/)</Label>
      <Input
        id="pos-amount-given"
        v-model="cart.amountGiven"
        type="number"
        min="0"
        step="0.10"
        inputmode="decimal"
        placeholder="0.00"
        :aria-invalid="cart.isCashInsufficient"
        :class="cart.isCashInsufficient ? 'border-destructive focus-visible:ring-destructive' : ''"
      />
    </div>

    <!-- Yape: nro. de operación + monto -->
    <div v-if="cart.isYape" class="space-y-2">
      <div class="space-y-1">
        <Label for="pos-yape-op" class="text-sm">N° de operación Yape</Label>
        <Input
          id="pos-yape-op"
          v-model="cart.yapeOperation"
          inputmode="numeric"
          placeholder="Ej. 123456789"
        />
      </div>
      <div class="space-y-1">
        <Label for="pos-yape-amount" class="text-sm">Monto pagado por Yape (S/)</Label>
        <Input
          id="pos-yape-amount"
          v-model="cart.yapeAmount"
          type="number"
          min="0"
          step="0.10"
          inputmode="decimal"
          placeholder="0.00"
          :aria-invalid="cart.isYapeInsufficient"
          :class="cart.isYapeInsufficient ? 'border-destructive focus-visible:ring-destructive' : ''"
        />
      </div>
    </div>

    <!-- Alerta: monto insuficiente -->
    <p
      v-if="cart.isCashInsufficient || cart.isYapeInsufficient"
      class="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
      role="alert"
    >
      <AlertCircleIcon class="mt-0.5 size-4 shrink-0" />
      <span>Faltan <strong>{{ money(cart.missingAmount) }}</strong> para completar el pago.</span>
    </p>

    <!-- Vuelto en efectivo -->
    <p
      v-if="cart.isCash && cart.change > 0"
      class="flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700"
    >
      <ArrowLeftRightIcon class="size-4 shrink-0" />
      <span>Vuelto: <strong>{{ money(cart.change) }}</strong></span>
    </p>

    <!-- Yape verificado -->
    <p
      v-if="cart.isYape && cart.canComplete"
      class="flex items-center gap-2 rounded-lg border border-purple-200 bg-purple-50 p-3 text-sm text-purple-700"
    >
      <SmartphoneIcon class="size-4 shrink-0" />
      <span>Yape verificado · Op. <strong>{{ cart.yapeOperation }}</strong></span>
    </p>
  </div>
</template>
