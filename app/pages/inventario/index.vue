<script setup lang="ts">
import {
  AlertTriangleIcon,
  BoxesIcon,
  CircleCheckIcon,
  CircleXIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  Trash2Icon,
} from "@lucide/vue";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Product, ProductSortBy, SortOrder } from "~/types/product";

definePageMeta({ layout: "private" });

const store = useProductsStore();

// --- Filtros ---
const searchInput = ref("");
const search = ref("");
const categoryValue = ref("all");
const sortBy = ref<ProductSortBy>("name");
const order = ref<SortOrder>("ASC");
const page = ref(1);
const limit = 10;

const categoryId = computed(() =>
  categoryValue.value === "all" ? undefined : Number(categoryValue.value),
);

const totalPages = computed(() => store.pages || 1);

async function load() {
  await store.fetchAll({
    search: search.value || undefined,
    categoryId: categoryId.value,
    sortBy: sortBy.value,
    order: order.value,
    page: page.value,
    limit,
  });
}

// Debounce de la búsqueda para no golpear el backend en cada tecla.
let debounceTimer: ReturnType<typeof setTimeout>;
watch(searchInput, (value) => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    search.value = value;
  }, 300);
});

// Al cambiar un filtro, se vuelve a la página 1.
watch([search, categoryValue, sortBy, order], () => {
  page.value = 1;
});

// Una sola clave de consulta evita recargas duplicadas al resetear la página.
const queryKey = computed(() =>
  JSON.stringify({
    search: search.value,
    categoryId: categoryId.value,
    sortBy: sortBy.value,
    order: order.value,
    page: page.value,
  }),
);
watch(queryKey, () => load());

onMounted(() => {
  Promise.all([store.fetchCategories(), store.fetchStats(), load()]);
});

const statCards = computed(() => [
  {
    label: "TOTAL DE PRODUCTOS",
    value: store.stats.total,
    icon: BoxesIcon,
    wrap: "bg-blue-100 text-blue-700",
  },
  {
    label: "EN STOCK",
    value: store.stats.inStock,
    icon: CircleCheckIcon,
    wrap: "bg-green-100 text-green-700",
  },
  {
    label: "STOCK BAJO",
    value: store.stats.lowStock,
    icon: AlertTriangleIcon,
    wrap: "bg-amber-100 text-amber-700",
  },
  {
    label: "SIN STOCK",
    value: store.stats.outOfStock,
    icon: CircleXIcon,
    wrap: "bg-red-100 text-red-700",
  },
]);

const sortItems: { label: string; value: ProductSortBy }[] = [
  { label: "Nombre", value: "name" },
  { label: "Categoría", value: "category" },
];

const formatMoney = (value: string | null) =>
  value == null ? "—" : `S/ ${Number(value).toFixed(2)}`;

// --- Modal crear/editar ---
const formOpen = ref(false);
const selectedProduct = ref<Product | null>(null);

const openCreate = () => {
  selectedProduct.value = null;
  formOpen.value = true;
};
const openEdit = (product: Product) => {
  selectedProduct.value = product;
  formOpen.value = true;
};

const onSaved = () => {
  load();
  store.fetchStats();
};

// --- Categorías ---
const categoryDialogOpen = ref(false);
const onCategoriesChanged = () => {
  load();
};

// --- Eliminar ---
const deleteOpen = ref(false);
const productToDelete = ref<Product | null>(null);
const deleting = ref(false);
const toast = useToast();

const askDelete = (product: Product) => {
  productToDelete.value = product;
  deleteOpen.value = true;
};

const confirmDelete = async () => {
  if (!productToDelete.value) return;
  deleting.value = true;
  try {
    await store.remove(productToDelete.value.id);
    toast.add({ title: "Producto eliminado", color: "success" });
    deleteOpen.value = false;
    load();
    store.fetchStats();
  } catch (error) {
    toast.add({
      title: "No se pudo eliminar",
      description: "El producto puede tener ventas o compras asociadas.",
      color: "error",
    });
    console.error(error);
  } finally {
    deleting.value = false;
  }
};
</script>

<template>
  <div class="space-y-6">
    <!-- Encabezado -->
    <div>
      <h1 class="text-2xl font-bold sm:text-3xl">Inventario</h1>
      <p class="text-sm text-muted-foreground">
        Gestiona todos los productos del vivero.
      </p>
    </div>

    <!-- Métricas -->
    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Card v-for="card in statCards" :key="card.label">
        <CardContent class="flex items-center gap-4 p-4">
          <div
            :class="[
              'flex size-12 shrink-0 items-center justify-center rounded-xl',
              card.wrap,
            ]"
          >
            <component :is="card.icon" class="size-6" />
          </div>
          <div class="min-w-0">
            <p class="text-xs font-semibold tracking-wide text-muted-foreground">
              {{ card.label }}
            </p>
            <p class="mt-0.5 text-2xl font-bold">{{ card.value }}</p>
          </div>
        </CardContent>
      </Card>
    </div>

    <!-- Barra de herramientas -->
    <Card>
      <CardContent class="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <div class="relative flex-1">
          <SearchIcon
            class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            v-model="searchInput"
            placeholder="Buscar productos..."
            class="pl-9"
            aria-label="Buscar producto por nombre"
          />
        </div>

        <Select v-model="categoryValue">
          <SelectTrigger class="w-full sm:w-52" aria-label="Filtrar por categoría">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas las categorías</SelectItem>
            <SelectItem
              v-for="cat in store.categories"
              :key="cat.id"
              :value="String(cat.id)"
            >
              {{ cat.name }}
            </SelectItem>
          </SelectContent>
        </Select>

        <Select v-model="sortBy">
          <SelectTrigger class="w-full sm:w-44" aria-label="Ordenar por">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem
              v-for="item in sortItems"
              :key="item.value"
              :value="item.value"
            >
              Ordenar: {{ item.label }}
            </SelectItem>
          </SelectContent>
        </Select>

        <Button
          variant="outline"
          :aria-label="`Orden ${order === 'ASC' ? 'ascendente' : 'descendente'}`"
          @click="order = order === 'ASC' ? 'DESC' : 'ASC'"
        >
          {{ order === "ASC" ? "Ascendente" : "Descendente" }}
        </Button>

        <div class="flex gap-2">
          <Button variant="outline" @click="categoryDialogOpen = true">
            Categorías
          </Button>
          <Button @click="openCreate">
            <PlusIcon />
            Nuevo
          </Button>
        </div>
      </CardContent>
    </Card>

    <!-- Tabla -->
    <Card class="overflow-hidden py-0">
      <div class="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Producto</TableHead>
              <TableHead class="hidden sm:table-cell">Categoría</TableHead>
              <TableHead>Precio</TableHead>
              <TableHead class="hidden md:table-cell">Costo</TableHead>
              <TableHead>Stock</TableHead>
              <TableHead class="hidden sm:table-cell">Estado</TableHead>
              <TableHead class="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow v-if="store.loading">
              <TableCell colspan="7" class="py-10 text-center text-muted-foreground">
                Cargando productos...
              </TableCell>
            </TableRow>
            <TableRow v-else-if="store.items.length === 0">
              <TableCell colspan="7" class="py-10 text-center text-muted-foreground">
                No se encontraron productos.
              </TableCell>
            </TableRow>
            <TableRow v-for="product in store.items" v-else :key="product.id">
              <TableCell class="font-medium">
                <div class="flex items-center gap-3">
                  <CommonProductImage
                    :src="product.imageUrl"
                    :alt="product.name"
                    class="size-10 shrink-0 rounded-md border"
                  />
                  <div class="min-w-0">
                    {{ product.name }}
                    <span class="mt-0.5 block text-xs text-muted-foreground sm:hidden">
                      {{ product.category?.name ?? "—" }}
                    </span>
                  </div>
                </div>
              </TableCell>
              <TableCell class="hidden sm:table-cell">
                <Badge variant="outline">{{ product.category?.name ?? "—" }}</Badge>
              </TableCell>
              <TableCell>{{ formatMoney(product.price) }}</TableCell>
              <TableCell class="hidden md:table-cell text-muted-foreground">
                {{ formatMoney(product.cost) }}
              </TableCell>
              <TableCell>
                <span
                  :class="[
                    'font-medium',
                    product.stock <= product.minStock ? 'text-orange-600' : '',
                  ]"
                >
                  {{ product.stock }}
                  <span class="text-xs text-muted-foreground">
                    / {{ product.minStock }}
                  </span>
                </span>
              </TableCell>
              <TableCell class="hidden sm:table-cell">
                <InventoryProductStatusBadge :status="product.status" />
              </TableCell>
              <TableCell class="text-right">
                <div class="flex justify-end gap-1">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Editar producto"
                    @click="openEdit(product)"
                  >
                    <PencilIcon />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Eliminar producto"
                    class="text-destructive"
                    @click="askDelete(product)"
                  >
                    <Trash2Icon />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>

      <!-- Paginación -->
      <div
        v-if="store.total > limit"
        class="flex items-center justify-between border-t px-4 py-3 text-sm"
      >
        <span class="text-muted-foreground">
          Página {{ page }} de {{ totalPages }} · {{ store.total }} productos
        </span>
        <div class="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            :disabled="page <= 1"
            @click="page--"
          >
            Anterior
          </Button>
          <Button
            variant="outline"
            size="sm"
            :disabled="page >= totalPages"
            @click="page++"
          >
            Siguiente
          </Button>
        </div>
      </div>
    </Card>

    <!-- Modal crear/editar -->
    <InventoryProductFormModal
      v-model:open="formOpen"
      :product="selectedProduct"
      @saved="onSaved"
    />

    <!-- Gestión de categorías -->
    <InventoryCategoryManagerDialog
      v-model:open="categoryDialogOpen"
      @changed="onCategoriesChanged"
    />

    <!-- Confirmación de borrado -->
    <CommonConfirmDialog
      v-model:open="deleteOpen"
      title="Eliminar producto"
      confirm-label="Eliminar"
      :loading="deleting"
      @confirm="confirmDelete"
    >
      <p class="text-sm text-muted-foreground">
        ¿Seguro que deseas eliminar
        <span class="font-semibold text-foreground">{{
          productToDelete?.name
        }}</span>? Esta acción no se puede deshacer.
      </p>
    </CommonConfirmDialog>
  </div>
</template>
