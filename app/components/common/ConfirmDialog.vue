<script setup lang="ts">
import type { ButtonVariants } from "@/components/ui/button";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/**
 * Diálogo de confirmación reutilizable para acciones destructivas o
 * irreversibles (F4.1 lo usa para borrar productos; reusable en F4.2+).
 */
withDefaults(
  defineProps<{
    title: string;
    description?: string;
    confirmLabel?: string;
    cancelLabel?: string;
    confirmVariant?: ButtonVariants["variant"];
    loading?: boolean;
  }>(),
  {
    description: undefined,
    confirmLabel: "Confirmar",
    cancelLabel: "Cancelar",
    confirmVariant: "destructive",
    loading: false,
  },
);

const emit = defineEmits<{ confirm: [] }>();
const open = defineModel<boolean>("open", { default: false });
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{{ title }}</DialogTitle>
        <DialogDescription v-if="description">
          {{ description }}
        </DialogDescription>
      </DialogHeader>
      <slot />
      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          :disabled="loading"
          @click="open = false"
        >
          {{ cancelLabel }}
        </Button>
        <Button
          type="button"
          :variant="confirmVariant"
          :disabled="loading"
          @click="emit('confirm')"
        >
          {{ loading ? "Procesando..." : confirmLabel }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
