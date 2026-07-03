<script setup lang="ts">
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import CashDifference from "@/components/cash/CashDifference.vue";
import type { CashRegister } from "~/types/cash-register";

defineProps<{ items: CashRegister[]; loading: boolean }>();

const money = (value: string | number | null) =>
  value == null ? "—" : `S/ ${Number(value).toFixed(2)}`;

const dateTime = (value: string | null) =>
  value
    ? new Date(value).toLocaleString("es-PE", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";
</script>

<template>
  <div class="overflow-x-auto">
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Apertura</TableHead>
          <TableHead>Cierre</TableHead>
          <TableHead class="text-right">Inicial</TableHead>
          <TableHead class="text-right">Esperado</TableHead>
          <TableHead class="text-right">Contado</TableHead>
          <TableHead>Arqueo</TableHead>
          <TableHead>Estado</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableEmpty v-if="!loading && items.length === 0" :colspan="7">
          Aún no hay cajas registradas.
        </TableEmpty>
        <TableRow v-for="c in items" :key="c.id">
          <TableCell class="whitespace-nowrap">{{ dateTime(c.openedAt) }}</TableCell>
          <TableCell class="whitespace-nowrap">{{ dateTime(c.closedAt) }}</TableCell>
          <TableCell class="text-right font-mono">{{ money(c.initialAmount) }}</TableCell>
          <TableCell class="text-right font-mono">{{ money(c.expectedAmount) }}</TableCell>
          <TableCell class="text-right font-mono">{{ money(c.finalAmount) }}</TableCell>
          <TableCell>
            <CashDifference
              v-if="c.status === 'CLOSED' && c.difference != null"
              :difference="Number(c.difference)"
              compact
            />
            <span v-else class="text-sm text-muted-foreground">—</span>
          </TableCell>
          <TableCell>
            <Badge
              :variant="c.status === 'OPEN' ? 'default' : 'secondary'"
            >
              {{ c.status === "OPEN" ? "Abierta" : "Cerrada" }}
            </Badge>
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  </div>
</template>
