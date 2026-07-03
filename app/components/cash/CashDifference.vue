<script setup lang="ts">
import {
  CheckCircle2Icon,
  TrendingDownIcon,
  TrendingUpIcon,
} from "@lucide/vue";

/**
 * Muestra el arqueo (diferencia entre el efectivo contado y el esperado).
 * Accesible: NO se apoya solo en el color — combina color + icono + texto
 * explícito (RNF de accesibilidad, WCAG 1.4.1 uso del color).
 */
const props = withDefaults(
  defineProps<{ difference: number; compact?: boolean }>(),
  { compact: false },
);

const state = computed(() => {
  const d = props.difference;
  if (Math.abs(d) < 0.005) {
    return {
      icon: CheckCircle2Icon,
      label: "La caja cuadra exactamente",
      classes: "border-primary/30 bg-primary/5 text-primary",
      sign: "",
    };
  }
  if (d > 0) {
    return {
      icon: TrendingUpIcon,
      label: "Sobrante",
      classes:
        "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-300",
      sign: "+",
    };
  }
  return {
    icon: TrendingDownIcon,
    label: "Faltante",
    classes:
      "border-destructive/30 bg-destructive/5 text-destructive",
    sign: "−",
  };
});

const amount = computed(() => `S/ ${Math.abs(props.difference).toFixed(2)}`);
</script>

<template>
  <div
    class="flex items-center gap-3 rounded-lg border px-4 py-3"
    :class="[state.classes, compact ? 'py-2' : '']"
    role="status"
  >
    <component :is="state.icon" class="size-5 shrink-0" aria-hidden="true" />
    <div class="min-w-0">
      <p class="text-sm font-semibold leading-tight">
        {{ state.label }}
      </p>
      <p class="font-mono text-base font-bold leading-tight">
        {{ state.sign }}{{ amount }}
      </p>
    </div>
  </div>
</template>
