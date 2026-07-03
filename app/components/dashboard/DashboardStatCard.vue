<script setup lang="ts">
import type { Component } from "vue";
import { Card, CardContent } from "@/components/ui/card";

/** Tarjeta KPI del dashboard (título, valor, subtítulo e icono con color). */
defineProps<{
  label: string;
  value: string;
  sub?: string;
  icon: Component;
  iconClass?: string;
}>();
</script>

<template>
  <Card>
    <CardContent class="p-4">
      <div class="flex items-start justify-between gap-2">
        <p class="text-xs font-medium tracking-wide text-muted-foreground">
          {{ label }}
        </p>
        <component :is="icon" class="size-5 shrink-0" :class="iconClass" />
      </div>
      <p class="mt-1 text-2xl font-bold">{{ value }}</p>
      <p v-if="sub" class="mt-0.5 text-xs text-muted-foreground">{{ sub }}</p>
    </CardContent>
  </Card>
</template>
