<script setup lang="ts">
import type { Component } from "vue";
import {
  LayoutDashboard,
  Wallet,
  ShoppingCart,
  Package,
  Receipt,
  ShoppingBag,
  Settings,
  LogOut,
} from "@lucide/vue";
import type { UserRole } from "~/types/auth";

defineEmits<{ navigate: [] }>();

const auth = useAuthStore();
const route = useRoute();

interface NavItem {
  to: string;
  label: string;
  icon: Component;
  roles: UserRole[];
}

// Ítems del sidebar del Figma (MainLayout). Filtrados por rol: el vendedor no
// ve Historial de Compras ni Configuración (solo admin).
const items: NavItem[] = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["admin", "seller"] },
  { to: "/caja", label: "Caja", icon: Wallet, roles: ["admin", "seller"] },
  { to: "/pos", label: "Punto de Venta", icon: ShoppingCart, roles: ["admin", "seller"] },
  { to: "/inventario", label: "Inventario", icon: Package, roles: ["admin", "seller"] },
  { to: "/historial-ventas", label: "Historial de Ventas", icon: Receipt, roles: ["admin", "seller"] },
  { to: "/historial-compras", label: "Historial de Compras", icon: ShoppingBag, roles: ["admin"] },
  { to: "/configuracion", label: "Configuración", icon: Settings, roles: ["admin"] },
];

const visibleItems = computed(() => {
  const role = auth.user?.role;
  return role ? items.filter((i) => i.roles.includes(role)) : [];
});

const initial = computed(() =>
  (auth.user?.name?.trim()?.[0] ?? "?").toUpperCase(),
);

const isActive = (to: string) =>
  route.path === to || route.path.startsWith(`${to}/`);
</script>

<template>
  <div class="flex h-full flex-col bg-sidebar text-sidebar-foreground">
    <!-- Brand -->
    <div class="flex flex-col items-center border-b border-white/10 px-5 pb-5 pt-6">
      <div
        class="mb-3 flex size-24 items-center justify-center overflow-hidden rounded-full border-2 border-white/30 bg-white shadow-md"
      >
        <img
          src="/images/logo-vivero.png"
          alt="Logo Vivero La Huerta"
          class="size-full scale-125 object-contain"
        >
      </div>
      <h1 class="font-brand text-lg font-extrabold tracking-wide">VIVERO</h1>
      <h2 class="font-brand text-xl font-bold tracking-wider text-[#A8C5A0]">
        LA HUERTA
      </h2>
      <p class="mt-1 text-xs uppercase tracking-widest opacity-40">
        Sistema Integral
      </p>
    </div>

    <!-- Navegación -->
    <nav class="flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
      <NuxtLink
        v-for="item in visibleItems"
        :key="item.to"
        :to="item.to"
        class="flex items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium outline-none transition-all focus-visible:ring-2 focus-visible:ring-sidebar-ring"
        :class="
          isActive(item.to)
            ? 'bg-sidebar-primary text-white shadow-sm'
            : 'opacity-60 hover:bg-white/10 hover:opacity-100'
        "
        :aria-current="isActive(item.to) ? 'page' : undefined"
        @click="$emit('navigate')"
      >
        <component :is="item.icon" class="size-[1.1rem] shrink-0" />
        <span>{{ item.label }}</span>
      </NuxtLink>
    </nav>

    <!-- Footer: usuario + logout -->
    <div class="border-t border-white/10 bg-black/20 px-4 py-4">
      <div class="flex items-center gap-3">
        <div
          class="flex size-9 shrink-0 items-center justify-center rounded-full bg-sidebar-primary text-sm font-bold text-sidebar-foreground"
        >
          {{ initial }}
        </div>
        <div class="min-w-0 flex-1">
          <p class="truncate text-sm font-semibold">
            {{ auth.user?.name ?? "Usuario" }}
          </p>
          <p class="truncate text-xs opacity-40">
            {{ auth.user?.email ?? "" }}
          </p>
        </div>
        <button
          type="button"
          class="rounded-lg p-2 opacity-60 outline-none transition-colors hover:bg-white/10 hover:opacity-100 focus-visible:ring-2 focus-visible:ring-sidebar-ring"
          aria-label="Cerrar sesión"
          @click="auth.logout()"
        >
          <LogOut class="size-4" />
        </button>
      </div>
    </div>
  </div>
</template>
