<script setup lang="ts">
import { XIcon } from "@lucide/vue";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const emit = defineEmits<{ changed: [] }>();
const open = defineModel<boolean>("open", { default: false });

const productsStore = useProductsStore();
const toast = useToast();

const newCategory = ref("");
const error = ref("");
const saving = ref(false);

watch(open, (isOpen) => {
  if (!isOpen) return;
  newCategory.value = "";
  error.value = "";
  productsStore.fetchCategories();
});

async function addCategory() {
  const name = newCategory.value.trim();
  error.value = "";
  if (!name) {
    error.value = "Ingresa un nombre de categoría";
    return;
  }
  if (
    productsStore.categories.some(
      (c) => c.name.toLowerCase() === name.toLowerCase(),
    )
  ) {
    error.value = "Esa categoría ya existe";
    return;
  }
  saving.value = true;
  try {
    await productsStore.createCategory(name);
    newCategory.value = "";
    toast.add({ title: "Categoría agregada", color: "success" });
    emit("changed");
  } catch (e) {
    toast.add({ title: "No se pudo agregar la categoría", color: "error" });
    console.error(e);
  } finally {
    saving.value = false;
  }
}

async function removeCategory(id: number, name: string) {
  try {
    await productsStore.removeCategory(id);
    toast.add({ title: `Categoría «${name}» eliminada`, color: "success" });
    emit("changed");
  } catch (e) {
    toast.add({
      title: "No se pudo eliminar",
      description: "La categoría puede tener productos asociados.",
      color: "error",
    });
    console.error(e);
  }
}
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>Gestionar categorías</DialogTitle>
        <DialogDescription>
          Crea o elimina categorías del inventario.
        </DialogDescription>
      </DialogHeader>

      <div class="space-y-4">
        <div class="space-y-2">
          <Label>Categorías existentes</Label>
          <div
            v-if="productsStore.categories.length"
            class="flex flex-wrap gap-2"
          >
            <Badge
              v-for="cat in productsStore.categories"
              :key="cat.id"
              variant="secondary"
              class="gap-1 py-1"
            >
              {{ cat.name }}
              <button
                type="button"
                class="rounded-full outline-none hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring"
                :aria-label="`Eliminar categoría ${cat.name}`"
                @click="removeCategory(cat.id, cat.name)"
              >
                <XIcon class="size-3" />
              </button>
            </Badge>
          </div>
          <p v-else class="text-xs text-muted-foreground">
            Aún no hay categorías.
          </p>
        </div>

        <form class="space-y-2" @submit.prevent="addCategory">
          <Label for="new-category">Agregar nueva categoría</Label>
          <div class="flex gap-2">
            <Input
              id="new-category"
              v-model="newCategory"
              placeholder="Nombre de la categoría"
              :aria-invalid="!!error"
              aria-describedby="err-new-category"
            />
            <Button type="submit" :disabled="saving">Agregar</Button>
          </div>
          <p
            v-if="error"
            id="err-new-category"
            role="alert"
            class="text-xs text-destructive"
          >
            {{ error }}
          </p>
        </form>
      </div>
    </DialogContent>
  </Dialog>
</template>
