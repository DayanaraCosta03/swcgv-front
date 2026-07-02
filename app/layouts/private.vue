<script setup lang="ts">
import { Menu, X, Sprout } from "@lucide/vue";

const mobileOpen = ref(false);

// Cerrar el drawer con Escape (accesibilidad).
onMounted(() => {
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") mobileOpen.value = false;
  };
  window.addEventListener("keydown", onKey);
  onUnmounted(() => window.removeEventListener("keydown", onKey));
});
</script>

<template>
  <div class="min-h-screen bg-background">
    <!-- Sidebar fijo (desktop lg+) -->
    <aside class="fixed left-0 top-0 z-30 hidden h-screen w-64 lg:flex lg:flex-col">
      <AppSidebar />
    </aside>

    <!-- Topbar (móvil) -->
    <header
      class="fixed inset-x-0 top-0 z-40 flex h-14 items-center gap-3 border-b border-white/10 bg-sidebar px-4 text-sidebar-foreground lg:hidden"
    >
      <button
        type="button"
        class="rounded-lg p-2 outline-none transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-sidebar-ring"
        aria-label="Abrir menú"
        @click="mobileOpen = true"
      >
        <Menu class="size-5" />
      </button>
      <div class="flex items-center gap-2">
        <Sprout class="size-6 text-[#A8C5A0]" />
        <span class="font-brand text-base font-bold tracking-wide">
          VIVERO LA HUERTA
        </span>
      </div>
    </header>

    <!-- Drawer (móvil) -->
    <div v-if="mobileOpen" class="fixed inset-0 z-50 flex lg:hidden">
      <div
        class="absolute inset-0 bg-black/50"
        aria-hidden="true"
        @click="mobileOpen = false"
      />
      <aside
        class="relative z-10 flex h-full w-72 max-w-[85vw] flex-col shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-label="Menú de navegación"
      >
        <button
          type="button"
          class="absolute right-3 top-3 z-10 rounded-lg p-1.5 text-sidebar-foreground outline-none transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-sidebar-ring"
          aria-label="Cerrar menú"
          @click="mobileOpen = false"
        >
          <X class="size-5" />
        </button>
        <AppSidebar @navigate="mobileOpen = false" />
      </aside>
    </div>

    <!-- Contenido -->
    <main class="min-h-screen pt-14 lg:ml-64 lg:pt-0">
      <div class="p-4 sm:p-6">
        <slot />
      </div>
    </main>
  </div>
</template>
