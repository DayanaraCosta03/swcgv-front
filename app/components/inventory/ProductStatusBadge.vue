<script setup lang="ts">
import type { BadgeVariants } from "@/components/ui/badge";
import { Badge } from "@/components/ui/badge";
import type { ProductStatus } from "~/types/product";

const props = defineProps<{ status: ProductStatus }>();

const config = computed<{
  label: string;
  variant: BadgeVariants["variant"];
  class?: string;
}>(() => {
  switch (props.status) {
    case "EN_STOCK":
      return { label: "EN STOCK", variant: "default" };
    case "STOCK_BAJO":
      return {
        label: "STOCK BAJO",
        variant: "default",
        class: "bg-orange-500 text-white",
      };
    default:
      return { label: "SIN STOCK", variant: "destructive" };
  }
});
</script>

<template>
  <Badge :variant="config.variant" :class="config.class" class="font-semibold">
    {{ config.label }}
  </Badge>
</template>
