<script setup lang="ts">
import { SproutIcon } from "@lucide/vue";

/**
 * Imagen de un producto. Muestra `src` (product.imageUrl) si existe; si no, un
 * placeholder de referencia (icono de brote sobre fondo verde suave). La clase
 * del contenedor (tamaño/forma) se pasa desde el padre y cae al nodo raíz.
 */
const props = defineProps<{ src?: string | null; alt: string }>();

const hasImage = computed(() => Boolean(props.src && props.src.trim()));
const failed = ref(false);

// Si la URL existe pero la imagen no carga, caemos al placeholder.
watch(
  () => props.src,
  () => {
    failed.value = false;
  },
);
</script>

<template>
  <div
    class="flex items-center justify-center overflow-hidden bg-gradient-to-br from-primary/15 to-primary/5"
  >
    <img
      v-if="hasImage && !failed"
      :src="src!"
      :alt="alt"
      class="size-full object-cover"
      @error="failed = true"
    >
    <SproutIcon v-else class="h-1/2 w-1/2 text-primary/40" aria-hidden="true" />
  </div>
</template>
