<script setup lang="ts">
import type { PaymentMethod } from "~/types/sale";
import { PAYMENT_METHOD_LABELS } from "~/types/sale";

/** Una línea del ticket ya calculada (sin depender de los decimales del back). */
export interface TicketLine {
  name: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

/** Datos completos para imprimir un ticket de venta. */
export interface TicketData {
  saleId: number;
  dateTime: string;
  sellerName: string;
  businessName: string;
  ruc?: string | null;
  phone?: string | null;
  address?: string | null;
  customerName?: string;
  customerDocument?: string;
  documentType?: "DNI" | "RUC";
  items: TicketLine[];
  total: number;
  paymentMethod: PaymentMethod;
  yapeOperation?: string;
  amountGiven?: number;
  change?: number;
}

defineProps<{ data: TicketData }>();

const money = (n: number) => `S/ ${n.toFixed(2)}`;
</script>

<template>
  <!--
    Ticket de venta. Oculto en pantalla (lo muestra el diálogo de éxito como
    vista previa y el CSS de impresión en @media print — ver main.css).
    Estilos inline sobrios: se imprime en blanco y negro, ancho de ticket.
  -->
  <div
    id="pos-ticket-print"
    class="mx-auto max-w-xs font-mono text-xs leading-tight text-black"
  >
    <!-- Encabezado del negocio -->
    <div class="text-center">
      <p class="text-sm font-bold uppercase">{{ data.businessName }}</p>
      <p v-if="data.ruc">RUC: {{ data.ruc }}</p>
      <p v-if="data.address">{{ data.address }}</p>
      <p v-if="data.phone">Tel: {{ data.phone }}</p>
    </div>

    <hr class="my-2 border-dashed border-black" >

    <!-- Datos de la venta -->
    <div class="space-y-0.5">
      <p><span class="font-semibold">Ticket:</span> #{{ data.saleId }}</p>
      <p><span class="font-semibold">Fecha:</span> {{ data.dateTime }}</p>
      <p><span class="font-semibold">Atendió:</span> {{ data.sellerName }}</p>
      <p v-if="data.customerName">
        <span class="font-semibold">Cliente:</span> {{ data.customerName }}
      </p>
      <p v-if="data.customerDocument">
        <span class="font-semibold">{{ data.documentType ?? "Doc" }}:</span>
        {{ data.customerDocument }}
      </p>
    </div>

    <hr class="my-2 border-dashed border-black" >

    <!-- Detalle de ítems -->
    <table class="w-full">
      <thead>
        <tr class="border-b border-black text-left">
          <th class="py-0.5">Cant</th>
          <th class="py-0.5">Producto</th>
          <th class="py-0.5 text-right">Importe</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(line, i) in data.items" :key="i" class="align-top">
          <td class="py-0.5 pr-1">{{ line.quantity }}</td>
          <td class="py-0.5 pr-1">
            {{ line.name }}
            <span class="block text-[10px] text-neutral-600">
              {{ money(line.unitPrice) }} c/u
            </span>
          </td>
          <td class="py-0.5 text-right">{{ money(line.subtotal) }}</td>
        </tr>
      </tbody>
    </table>

    <hr class="my-2 border-dashed border-black" >

    <!-- Totales y pago -->
    <div class="space-y-0.5">
      <div class="flex justify-between text-sm font-bold">
        <span>TOTAL</span>
        <span>{{ money(data.total) }}</span>
      </div>
      <div class="flex justify-between">
        <span>Pago</span>
        <span>{{ PAYMENT_METHOD_LABELS[data.paymentMethod] }}</span>
      </div>
      <div v-if="data.amountGiven != null" class="flex justify-between">
        <span>Recibido</span>
        <span>{{ money(data.amountGiven) }}</span>
      </div>
      <div v-if="data.change != null && data.change > 0" class="flex justify-between">
        <span>Vuelto</span>
        <span>{{ money(data.change) }}</span>
      </div>
      <div v-if="data.yapeOperation" class="flex justify-between">
        <span>Op. Yape</span>
        <span>{{ data.yapeOperation }}</span>
      </div>
    </div>

    <hr class="my-2 border-dashed border-black" >

    <p class="text-center text-[10px]">
      ¡Gracias por su compra!<br >
      Comprobante interno · No válido como comprobante SUNAT
    </p>
  </div>
</template>
