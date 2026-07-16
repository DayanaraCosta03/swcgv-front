<script setup lang="ts">
import {
  ArrowLeftRightIcon,
  BanknoteIcon,
  CheckCircleIcon,
  PrinterIcon,
  SearchIcon,
  ShoppingCartIcon,
  UsersIcon,
} from "@lucide/vue";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { TicketData } from "@/components/pos/PosTicket.vue";
import type { Product } from "~/types/product";

definePageMeta({ layout: "private" });

const products = useProductsStore();
const cart = useCartStore();
const config = useConfigStore();
const cash = useCashRegisterStore();
const auth = useAuthStore();
const toast = useToast();

// --- Estado de caja (banner bloqueante) ---
// Store compartido con la pantalla Caja (F6.1): una sola fuente de verdad.

// --- Catálogo ---
const search = ref("");
const categoryValue = ref("all");
const highlighted = ref(0);

const filteredProducts = computed(() => {
  const term = search.value.trim().toLowerCase();
  const cat = categoryValue.value;
  return products.items.filter((p) => {
    const matchesSearch = !term || p.name.toLowerCase().includes(term);
    const matchesCat = cat === "all" || p.categoryId === Number(cat);
    return matchesSearch && matchesCat && p.stock > 0;
  });
});

// Al cambiar el filtro, reinicia el índice resaltado.
watch([search, categoryValue], () => {
  highlighted.value = 0;
});

const addToCart = (product: Product) => {
  if (!cart.addProduct(product)) {
    toast.add({ title: "No hay suficiente stock disponible", color: "warning" });
  }
};

const focusSearch = () => {
  const el = document.getElementById("pos-search") as HTMLInputElement | null;
  el?.focus();
  el?.select();
};

// Navegación por teclado en el buscador: flechas mueven, Enter agrega.
const onSearchKeydown = (event: KeyboardEvent) => {
  const list = filteredProducts.value;
  if (event.key === "ArrowDown") {
    event.preventDefault();
    highlighted.value = Math.min(list.length - 1, highlighted.value + 1);
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    highlighted.value = Math.max(0, highlighted.value - 1);
  } else if (event.key === "Enter") {
    event.preventDefault();
    const product = list[highlighted.value];
    if (product) addToCart(product);
  }
};

// Atajo global: F2 enfoca el buscador. F9 (cobrar) lo maneja PosCart.
const onGlobalKeydown = (event: KeyboardEvent) => {
  if (event.key === "F2") {
    event.preventDefault();
    focusSearch();
  }
};

const loadCatalog = () =>
  products.fetchAll({ sortBy: "name", order: "ASC", page: 1, limit: 1000 });

onMounted(() => {
  cash.fetchCurrent();
  loadCatalog();
  products.fetchCategories();
  config.load();
  window.addEventListener("keydown", onGlobalKeydown);
});

onUnmounted(() => {
  window.removeEventListener("keydown", onGlobalKeydown);
});

// --- Venta registrada: ticket + confirmación ---
const ticket = ref<TicketData | null>(null);
const successOpen = ref(false);

function onSold(data: TicketData) {
  ticket.value = data;
  successOpen.value = true;
  loadCatalog(); // refresca el stock tras la venta
}

function printTicket() {
  window.print();
}

function newSale() {
  successOpen.value = false;
  nextTick(focusSearch);
}

const formatMoney = (value: string) => `S/ ${Number(value).toFixed(2)}`;

const shortcuts = [
  { key: "F2", label: "Buscar" },
  { key: "↑ ↓", label: "Navegar" },
  { key: "Enter", label: "Agregar" },
  { key: "+ / −", label: "Cantidad" },
  { key: "Supr", label: "Quitar" },
  { key: "F9", label: "Cobrar" },
];
</script>

<template>
  <div class="space-y-5">
    <!-- Encabezado -->
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="text-2xl font-bold sm:text-3xl">Punto de Venta</h1>
        <p class="text-sm text-muted-foreground">
          Registra ventas de forma rápida y con el teclado.
        </p>
        <NuxtLink
          v-if="auth.isAdmin"
          to="/clientes"
          class="mt-1 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <UsersIcon class="size-4" />
          Gestionar clientes
        </NuxtLink>
      </div>
      <!-- Atajos de teclado visibles -->
      <ul class="flex flex-wrap gap-2" aria-label="Atajos de teclado">
        <li
          v-for="s in shortcuts"
          :key="s.key"
          class="flex items-center gap-1.5 rounded-md border bg-card px-2 py-1 text-xs"
        >
          <kbd class="rounded bg-muted px-1.5 py-0.5 font-mono font-semibold">{{ s.key }}</kbd>
          <span class="text-muted-foreground">{{ s.label }}</span>
        </li>
      </ul>
    </div>

    <!-- Banner: caja cerrada -->
    <Card v-if="!cash.loading && !cash.isOpen" class="border-destructive/30 bg-destructive/5">
      <CardContent class="flex flex-col items-center gap-2 p-8 text-center">
        <div class="flex size-14 items-center justify-center rounded-full bg-destructive/10">
          <BanknoteIcon class="size-7 text-destructive" />
        </div>
        <p class="text-lg font-bold text-destructive">Caja cerrada</p>
        <p class="text-sm text-muted-foreground">
          Debes abrir la caja antes de registrar ventas.
        </p>
        <Button class="mt-2" @click="navigateTo('/caja')">
          Abrir caja
        </Button>
      </CardContent>
    </Card>

    <!-- POS -->
    <div v-else-if="!cash.loading" class="grid gap-6 lg:grid-cols-3">
      <!-- Catálogo -->
      <div class="lg:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle class="text-base sm:text-lg">Catálogo de productos</CardTitle>
            <div class="mt-3 flex flex-col gap-3 sm:flex-row">
              <div class="relative flex-1">
                <SearchIcon
                  class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  id="pos-search"
                  v-model="search"
                  placeholder="Buscar productos... (F2)"
                  class="pl-9"
                  aria-label="Buscar productos"
                  autocomplete="off"
                  @keydown="onSearchKeydown"
                />
              </div>
              <Select v-model="categoryValue">
                <SelectTrigger class="w-full sm:w-48" aria-label="Filtrar por categoría">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas las categorías</SelectItem>
                  <SelectItem
                    v-for="c in products.categories"
                    :key="c.id"
                    :value="String(c.id)"
                  >
                    {{ c.name }}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent class="max-h-[58vh] overflow-y-auto p-3">
            <div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <button
                v-for="(product, index) in filteredProducts"
                :key="product.id"
                type="button"
                :class="[
                  'rounded-lg border bg-card p-3 text-left transition-all hover:shadow-md active:scale-95',
                  index === highlighted ? 'ring-2 ring-primary' : '',
                ]"
                @click="addToCart(product)"
                @mouseenter="highlighted = index"
              >
                <CommonProductImage
                  :src="product.imageUrl"
                  :alt="product.name"
                  class="mb-2 aspect-square w-full rounded-md"
                />
                <div class="mb-2 flex items-start justify-between gap-1">
                  <Badge variant="outline" class="max-w-[70%] truncate">
                    {{ product.category?.name ?? "—" }}
                  </Badge>
                  <span class="shrink-0 text-xs text-muted-foreground">
                    {{ product.stock }}
                  </span>
                </div>
                <h3 class="mb-2 line-clamp-2 text-sm font-semibold">{{ product.name }}</h3>
                <p class="text-lg font-bold text-primary">{{ formatMoney(product.price) }}</p>
              </button>
            </div>
            <p
              v-if="filteredProducts.length === 0"
              class="py-8 text-center text-sm text-muted-foreground"
            >
              No se encontraron productos con stock.
            </p>
          </CardContent>
        </Card>
      </div>

      <!-- Carrito -->
      <div class="lg:col-span-1">
        <Card class="lg:sticky lg:top-6">
          <CardHeader>
            <CardTitle class="flex items-center gap-2 text-base">
              <ShoppingCartIcon class="size-4" />
              Carrito
              <Badge v-if="!cart.isEmpty" class="ml-auto">{{ cart.totalItems }}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <PosCart @sold="onSold" />
          </CardContent>
        </Card>
      </div>
    </div>

    <!-- Ticket imprimible: oculto en pantalla (fuera del viewport), visible al imprimir -->
    <PosTicket
      v-if="ticket"
      :data="ticket"
      class="pointer-events-none absolute -left-[9999px] top-0"
      aria-hidden="true"
    />

    <!-- Confirmación de venta (como el Figma) -->
    <Dialog v-model:open="successOpen">
      <DialogContent class="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle class="flex items-center gap-2 text-primary">
            <CheckCircleIcon class="size-6" />
            ¡Venta registrada!
          </DialogTitle>
        </DialogHeader>
        <div class="py-4 text-center">
          <div
            class="mx-auto mb-4 flex size-16 items-center justify-center rounded-full bg-primary/10"
          >
            <CheckCircleIcon class="size-10 text-primary" />
          </div>
          <p class="mb-1 text-lg font-semibold">Venta procesada exitosamente</p>
          <p class="mb-4 text-sm text-muted-foreground">Ticket #{{ ticket?.saleId }}</p>
          <div
            v-if="ticket?.change && ticket.change > 0"
            class="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-sm text-blue-700"
          >
            <ArrowLeftRightIcon class="size-4" />
            <span class="font-medium">
              Vuelto a entregar: S/ {{ ticket.change.toFixed(2) }}
            </span>
          </div>
        </div>
        <div class="flex gap-3">
          <Button variant="outline" class="flex-1" @click="printTicket">
            <PrinterIcon class="mr-2 size-4" />
            Imprimir ticket
          </Button>
          <Button class="flex-1" @click="newSale">Nueva venta</Button>
        </div>
      </DialogContent>
    </Dialog>
  </div>
</template>
