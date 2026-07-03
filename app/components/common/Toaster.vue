<script setup lang="ts">
import {
  CheckCircleIcon,
  InfoIcon,
  TriangleAlertIcon,
  XCircleIcon,
  XIcon,
} from "@lucide/vue";
import type { ToastColor } from "~/composables/useToast";

// Contenedor único de toasts (F8.1). Reemplaza el overlay de <UApp> de @nuxt/ui.
// Se monta una sola vez en app.vue y lee la cola global del composable useToast.
const { toasts, remove } = useToast();

const icons: Record<ToastColor, Component> = {
  success: CheckCircleIcon,
  error: XCircleIcon,
  warning: TriangleAlertIcon,
  info: InfoIcon,
};

// Estilo por color con contraste AA sobre fondo claro.
const styles: Record<ToastColor, string> = {
  success: "border-l-green-600 text-green-700",
  error: "border-l-red-600 text-red-700",
  warning: "border-l-amber-600 text-amber-700",
  info: "border-l-sky-600 text-sky-700",
};
</script>

<template>
  <div
    class="pointer-events-none fixed inset-x-0 bottom-0 z-[100] flex flex-col items-center gap-2 p-4 sm:inset-x-auto sm:right-0 sm:items-end"
    aria-live="polite"
    aria-atomic="false"
  >
    <div
      v-for="t in toasts"
      :key="t.id"
      class="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-lg border border-l-4 bg-card p-4 shadow-lg"
      :class="styles[t.color]"
      :role="t.color === 'error' ? 'alert' : 'status'"
    >
      <component :is="icons[t.color]" class="mt-0.5 size-5 shrink-0" />
      <div class="min-w-0 flex-1">
        <p class="text-sm font-semibold text-foreground">{{ t.title }}</p>
        <p v-if="t.description" class="mt-0.5 text-sm text-muted-foreground">
          {{ t.description }}
        </p>
      </div>
      <button
        type="button"
        class="shrink-0 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        aria-label="Cerrar notificación"
        @click="remove(t.id)"
      >
        <XIcon class="size-4" />
      </button>
    </div>
  </div>
</template>
