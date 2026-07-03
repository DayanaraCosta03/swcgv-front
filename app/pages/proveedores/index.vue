<script setup lang="ts">
import {
  ArrowLeftIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  Trash2Icon,
  TruckIcon,
} from "@lucide/vue";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Supplier } from "~/types/supplier";

// Directorio de proveedores (F8.1, opción C): solo-admin y sin ítem en el
// sidebar; se llega desde el Historial de Compras. Las compras leen este mismo
// listado vía GET /suppliers.
definePageMeta({ layout: "private", middleware: "admin" });

const store = useSuppliersStore();
const toast = useToast();

// --- Filtros ---
const searchInput = ref("");
const search = ref("");
const page = ref(1);
const limit = 10;

const totalPages = computed(() => store.pages || 1);

async function load() {
  await store.fetchAll({ search: search.value || undefined, page: page.value, limit });
}

let debounceTimer: ReturnType<typeof setTimeout>;
watch(searchInput, (value) => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    search.value = value;
  }, 300);
});

watch(search, () => {
  page.value = 1;
});

const queryKey = computed(() =>
  JSON.stringify({ search: search.value, page: page.value }),
);
watch(queryKey, () => load());

onMounted(() => {
  Promise.all([store.fetchStats(), load()]);
});

// --- Modal crear/editar ---
const formOpen = ref(false);
const selectedSupplier = ref<Supplier | null>(null);

const openCreate = () => {
  selectedSupplier.value = null;
  formOpen.value = true;
};
const openEdit = (supplier: Supplier) => {
  selectedSupplier.value = supplier;
  formOpen.value = true;
};
const onSaved = () => {
  load();
  store.fetchStats();
};

// --- Eliminar ---
const deleteOpen = ref(false);
const supplierToDelete = ref<Supplier | null>(null);
const deleting = ref(false);

const askDelete = (supplier: Supplier) => {
  supplierToDelete.value = supplier;
  deleteOpen.value = true;
};

const confirmDelete = async () => {
  if (!supplierToDelete.value) return;
  deleting.value = true;
  try {
    await store.remove(supplierToDelete.value.id);
    toast.add({ title: "Proveedor eliminado", color: "success" });
    deleteOpen.value = false;
    load();
    store.fetchStats();
  } catch (error) {
    toast.add({
      title: "No se pudo eliminar",
      description: "El proveedor puede tener compras asociadas en el sistema.",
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
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <NuxtLink
          to="/historial-compras"
          class="mb-1 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeftIcon class="size-4" />
          Volver a compras
        </NuxtLink>
        <h1 class="text-2xl font-bold sm:text-3xl">Proveedores</h1>
        <p class="text-sm text-muted-foreground">
          Directorio de proveedores del vivero.
        </p>
      </div>
    </div>

    <!-- Métricas -->
    <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardContent class="flex items-center gap-4 p-4">
          <div
            class="flex size-12 shrink-0 items-center justify-center rounded-xl bg-teal-100 text-teal-700"
          >
            <TruckIcon class="size-6" />
          </div>
          <div class="min-w-0">
            <p class="text-xs font-semibold tracking-wide text-muted-foreground">
              TOTAL DE PROVEEDORES
            </p>
            <p class="mt-0.5 text-2xl font-bold">{{ store.stats.total }}</p>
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
            placeholder="Buscar proveedor por nombre, RUC o correo..."
            class="pl-9"
            aria-label="Buscar proveedor"
          />
        </div>
        <Button @click="openCreate">
          <PlusIcon />
          Nuevo proveedor
        </Button>
      </CardContent>
    </Card>

    <!-- Tabla -->
    <Card class="overflow-hidden py-0">
      <div class="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Proveedor</TableHead>
              <TableHead>RUC</TableHead>
              <TableHead class="hidden sm:table-cell">Teléfono</TableHead>
              <TableHead class="hidden md:table-cell">Correo</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead class="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow v-if="store.loading">
              <TableCell colspan="6" class="py-10 text-center text-muted-foreground">
                Cargando proveedores...
              </TableCell>
            </TableRow>
            <TableRow v-else-if="store.items.length === 0">
              <TableCell colspan="6" class="py-10 text-center text-muted-foreground">
                No se encontraron proveedores.
              </TableCell>
            </TableRow>
            <TableRow v-for="supplier in store.items" v-else :key="supplier.id">
              <TableCell class="font-medium">
                {{ supplier.name }}
                <span
                  v-if="supplier.address"
                  class="mt-0.5 block text-xs text-muted-foreground"
                >
                  {{ supplier.address }}
                </span>
              </TableCell>
              <TableCell class="text-muted-foreground">
                {{ supplier.ruc || "—" }}
              </TableCell>
              <TableCell class="hidden sm:table-cell text-muted-foreground">
                {{ supplier.phoneNumber || "—" }}
              </TableCell>
              <TableCell class="hidden md:table-cell text-muted-foreground">
                {{ supplier.email || "—" }}
              </TableCell>
              <TableCell>
                <Badge :variant="supplier.isActive ? 'default' : 'outline'">
                  {{ supplier.isActive ? "Activo" : "Inactivo" }}
                </Badge>
              </TableCell>
              <TableCell class="text-right">
                <div class="flex justify-end gap-1">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Editar proveedor"
                    @click="openEdit(supplier)"
                  >
                    <PencilIcon />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Eliminar proveedor"
                    class="text-destructive"
                    @click="askDelete(supplier)"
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
          Página {{ page }} de {{ totalPages }} · {{ store.total }} proveedores
        </span>
        <div class="flex gap-2">
          <Button variant="outline" size="sm" :disabled="page <= 1" @click="page--">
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
    <SupplierFormModal
      v-model:open="formOpen"
      :supplier="selectedSupplier"
      @saved="onSaved"
    />

    <!-- Confirmación de borrado -->
    <CommonConfirmDialog
      v-model:open="deleteOpen"
      title="Eliminar proveedor"
      confirm-label="Eliminar"
      :loading="deleting"
      @confirm="confirmDelete"
    >
      <p class="text-sm text-muted-foreground">
        ¿Seguro que deseas eliminar a
        <span class="font-semibold text-foreground">{{
          supplierToDelete?.name
        }}</span>? El registro se eliminará de forma lógica.
      </p>
    </CommonConfirmDialog>
  </div>
</template>
