<script setup lang="ts">
import {
  AlertTriangleIcon,
  HistoryIcon,
  WalletIcon,
} from "@lucide/vue";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import CashDayMetrics from "@/components/cash/CashDayMetrics.vue";
import CashDifference from "@/components/cash/CashDifference.vue";
import CashHistory from "@/components/cash/CashHistory.vue";

definePageMeta({ layout: "private" });

const cash = useCashRegisterStore();
const auth = useAuthStore();
const toast = useToast();

const money = (value: number) => `S/ ${value.toFixed(2)}`;

const openedAtLabel = computed(() =>
  cash.current?.openedAt
    ? new Date(cash.current.openedAt).toLocaleString("es-PE", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "",
);

// --- Apertura ---
const openDialog = ref(false);
const initialAmount = ref("");

function startOpen() {
  cash.error = null;
  initialAmount.value = "";
  openDialog.value = true;
}

async function confirmOpen() {
  const amount = Number(initialAmount.value);
  if (initialAmount.value === "" || Number.isNaN(amount) || amount < 0) {
    toast.add({ title: "Ingresa un monto inicial válido (S/ 0 o más).", color: "warning" });
    return;
  }
  if (await cash.open(amount)) {
    openDialog.value = false;
    toast.add({ title: "Caja abierta exitosamente", color: "success" });
  }
}

// --- Cierre ---
const closeDialog = ref(false);
const finalAmount = ref("");

const finalNumber = computed(() => {
  const n = Number(finalAmount.value);
  return finalAmount.value === "" || Number.isNaN(n) ? null : n;
});
const liveDifference = computed(() =>
  finalNumber.value === null ? null : finalNumber.value - cash.expectedCash,
);

function startClose() {
  cash.error = null;
  finalAmount.value = "";
  closeDialog.value = true;
}

async function confirmClose() {
  if (finalNumber.value === null || finalNumber.value < 0) {
    toast.add({ title: "Ingresa el monto final contado (S/ 0 o más).", color: "warning" });
    return;
  }
  if (await cash.close(finalNumber.value)) {
    closeDialog.value = false;
    toast.add({ title: "Caja cerrada exitosamente", color: "success" });
    if (auth.isAdmin) cash.fetchHistory();
  }
}

onMounted(() => {
  cash.fetchCurrent();
  if (auth.isAdmin) cash.fetchHistory();
});
</script>

<template>
  <div class="space-y-6">
    <!-- Encabezado -->
    <div>
      <h1 class="text-2xl font-bold sm:text-3xl">Control de Caja</h1>
      <p class="text-sm text-muted-foreground">
        Gestión de la caja diaria del vivero.
      </p>
    </div>

    <!-- Estado de la caja -->
    <Card>
      <CardHeader>
        <div class="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <CardTitle class="flex items-center gap-2 text-base sm:text-lg">
              <WalletIcon class="size-5" />
              Estado de la caja
            </CardTitle>
            <CardDescription class="mt-1">
              {{ cash.isOpen ? `Abierta desde ${openedAtLabel}` : "La caja está cerrada" }}
            </CardDescription>
          </div>
          <Badge
            :variant="cash.isOpen ? 'default' : 'destructive'"
            class="self-start sm:self-auto"
          >
            {{ cash.isOpen ? "ABIERTA" : "CERRADA" }}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <!-- Cargando -->
        <p v-if="cash.loading && !cash.current" class="py-8 text-center text-sm text-muted-foreground">
          Cargando estado de la caja…
        </p>

        <!-- Caja cerrada -->
        <div
          v-else-if="!cash.isOpen"
          class="rounded-xl border border-dashed border-destructive/40 bg-destructive/5 px-4 py-8 text-center"
        >
          <div class="mx-auto mb-4 flex size-16 items-center justify-center rounded-full bg-destructive/10">
            <WalletIcon class="size-8 text-destructive" />
          </div>
          <p class="mb-1 text-lg font-bold text-destructive">Caja cerrada</p>
          <p class="mb-5 text-sm text-muted-foreground">
            Debes abrir la caja antes de registrar ventas del día.
          </p>
          <Button size="lg" @click="startOpen">
            <WalletIcon class="mr-2 size-5" />
            Abrir caja
          </Button>
        </div>

        <!-- Caja abierta -->
        <div v-else class="space-y-6">
          <CashDayMetrics
            :initial-amount="Number(cash.current!.initialAmount)"
            :expected-cash="cash.expectedCash"
            :summary="cash.summary"
          />
          <div class="flex justify-end">
            <Button variant="destructive" @click="startClose">
              <WalletIcon class="mr-2 size-4" />
              Cerrar caja
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>

    <!-- Historial de cajas (solo admin) -->
    <Card v-if="auth.isAdmin">
      <CardHeader>
        <CardTitle class="flex items-center gap-2 text-base sm:text-lg">
          <HistoryIcon class="size-5" />
          Historial de cajas
        </CardTitle>
        <CardDescription>Arqueos de cajas anteriores.</CardDescription>
      </CardHeader>
      <CardContent>
        <CashHistory :items="cash.history" :loading="cash.loading" />
      </CardContent>
    </Card>

    <!-- Diálogo: abrir caja -->
    <Dialog v-model:open="openDialog">
      <DialogContent class="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Abrir caja</DialogTitle>
          <DialogDescription>
            Ingresa el monto inicial en efectivo con el que abres la caja.
          </DialogDescription>
        </DialogHeader>
        <div class="space-y-2 py-2">
          <Label for="initial-amount">Monto inicial (S/)</Label>
          <Input
            id="initial-amount"
            v-model="initialAmount"
            type="number"
            min="0"
            step="0.01"
            inputmode="decimal"
            placeholder="0.00"
            @keydown.enter.prevent="confirmOpen"
          />
          <p v-if="cash.error" class="text-sm text-destructive" role="alert">
            {{ cash.error }}
          </p>
        </div>
        <DialogFooter>
          <Button variant="outline" :disabled="cash.submitting" @click="openDialog = false">
            Cancelar
          </Button>
          <Button :disabled="cash.submitting" @click="confirmOpen">
            {{ cash.submitting ? "Abriendo…" : "Abrir caja" }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <!-- Diálogo: cerrar caja (irreversible) -->
    <Dialog v-model:open="closeDialog">
      <DialogContent class="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Cerrar caja</DialogTitle>
          <DialogDescription>
            Cuenta el efectivo en caja e ingrésalo para calcular el arqueo.
          </DialogDescription>
        </DialogHeader>
        <div class="space-y-4 py-2">
          <div class="rounded-lg border bg-muted/40 p-3">
            <p class="text-sm text-muted-foreground">Efectivo esperado</p>
            <p class="text-xl font-bold text-primary">{{ money(cash.expectedCash) }}</p>
          </div>
          <div class="space-y-2">
            <Label for="final-amount">Monto final contado (S/)</Label>
            <Input
              id="final-amount"
              v-model="finalAmount"
              type="number"
              min="0"
              step="0.01"
              inputmode="decimal"
              placeholder="0.00"
            />
          </div>
          <CashDifference v-if="liveDifference !== null" :difference="liveDifference" />
          <div
            class="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200"
          >
            <AlertTriangleIcon class="mt-0.5 size-4 shrink-0" />
            <span>El cierre de caja es <strong>irreversible</strong>. Verifica el monto contado antes de confirmar.</span>
          </div>
          <p v-if="cash.error" class="text-sm text-destructive" role="alert">
            {{ cash.error }}
          </p>
        </div>
        <DialogFooter>
          <Button variant="outline" :disabled="cash.submitting" @click="closeDialog = false">
            Cancelar
          </Button>
          <Button variant="destructive" :disabled="cash.submitting" @click="confirmClose">
            {{ cash.submitting ? "Cerrando…" : "Cerrar caja" }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>
