<script setup lang="ts">
useHead({
  htmlAttrs: { lang: "es" },
  title: "Sistema Web de Gestión Comercial para Vivero",
});
</script>

<template>
  <div>
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
    <CommonToaster />
  </div>
</template>
