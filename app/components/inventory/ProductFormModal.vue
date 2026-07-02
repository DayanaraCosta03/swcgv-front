<script setup lang="ts">
import * as z from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Product } from "~/types/product";

const props = defineProps<{ product?: Product | null }>();
const emit = defineEmits<{ saved: [] }>();
const open = defineModel<boolean>("open", { default: false });

const productsStore = useProductsStore();
const toast = useToast();

const isEdit = computed(() => !!props.product);
const loading = ref(false);

const schema = z.object({
  name: z
    .string("El nombre es requerido")
    .trim()
    .min(1, "El nombre es requerido")
    .max(200, "Máximo 200 caracteres"),
  categoryName: z
    .string("La categoría es requerida")
    .trim()
    .min(1, "La categoría es requerida"),
  price: z
    .number("El precio es requerido")
    .positive("El precio debe ser mayor a 0"),
  stock: z
    .number("El stock es requerido")
    .int("Debe ser un número entero")
    .min(0, "El stock no puede ser negativo"),
  minStock: z
    .number("El stock mínimo es requerido")
    .int("Debe ser un número entero")
    .min(0, "El stock mínimo no puede ser negativo"),
  description: z.string().max(1000, "Máximo 1000 caracteres").optional(),
});

// Los inputs numéricos viven como string, pero un <input type="number"> puede
// entregar un number; el tipo lo refleja y `toNum` maneja ambos casos.
const form = reactive<{
  name: string;
  categoryName: string;
  price: string | number;
  stock: string | number;
  minStock: string | number;
  description: string;
}>({
  name: "",
  categoryName: "",
  price: "",
  stock: "",
  minStock: "10",
  description: "",
});
const errors = ref<Record<string, string>>({});

const toNum = (v: string | number): number | undefined => {
  if (typeof v === "number") return Number.isNaN(v) ? undefined : v;
  if (v.trim() === "") return undefined;
  const n = Number(v);
  return Number.isNaN(n) ? undefined : n;
};

const clearErrors = () => {
  errors.value = {};
};

watch(open, (isOpen) => {
  if (!isOpen) return;
  clearErrors();
  form.name = props.product?.name ?? "";
  form.categoryName = props.product?.category?.name ?? "";
  form.price = props.product ? String(props.product.price) : "";
  form.stock = props.product != null ? String(props.product.stock) : "";
  form.minStock = props.product != null ? String(props.product.minStock) : "10";
  form.description = props.product?.description ?? "";
  if (!productsStore.categories.length) productsStore.fetchCategories();
});

async function onSubmit() {
  clearErrors();
  const parsed = schema.safeParse({
    name: form.name,
    categoryName: form.categoryName,
    price: toNum(form.price),
    stock: toNum(form.stock),
    minStock: toNum(form.minStock),
    description: form.description || undefined,
  });

  if (!parsed.success) {
    const collected: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as string;
      if (key && !collected[key]) collected[key] = issue.message;
    }
    errors.value = collected;
    return;
  }

  loading.value = true;
  try {
    if (isEdit.value) {
      await productsStore.update(props.product!.id, parsed.data);
    } else {
      await productsStore.create(parsed.data);
    }
    toast.add({
      title: isEdit.value ? "Producto actualizado" : "Producto creado",
      color: "success",
    });
    open.value = false;
    emit("saved");
  } catch (error) {
    toast.add({
      title: "No se pudo guardar el producto",
      description: "Revisa los datos e inténtalo de nuevo.",
      color: "error",
    });
    console.error(error);
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="max-h-[90vh] gap-4 overflow-y-auto sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>{{
          isEdit ? "Editar producto" : "Agregar nuevo producto"
        }}</DialogTitle>
        <DialogDescription>
          Completa la información del producto. Los campos con * son
          obligatorios.
        </DialogDescription>
      </DialogHeader>

      <form class="grid grid-cols-1 gap-4 sm:grid-cols-2" @submit.prevent="onSubmit">
        <div class="space-y-2 sm:col-span-2">
          <Label for="product-name">Nombre *</Label>
          <Input
            id="product-name"
            v-model="form.name"
            placeholder="Ej. Rosal rojo"
            :aria-invalid="!!errors.name"
            aria-describedby="err-name"
          />
          <p v-if="errors.name" id="err-name" role="alert" class="text-xs text-destructive">
            {{ errors.name }}
          </p>
        </div>

        <div class="space-y-2 sm:col-span-2">
          <Label for="product-category">Categoría *</Label>
          <Select v-model="form.categoryName">
            <SelectTrigger
              id="product-category"
              class="w-full"
              :aria-invalid="!!errors.categoryName"
              aria-describedby="err-category"
            >
              <SelectValue placeholder="Selecciona una categoría" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem
                v-for="cat in productsStore.categories"
                :key="cat.id"
                :value="cat.name"
              >
                {{ cat.name }}
              </SelectItem>
            </SelectContent>
          </Select>
          <p
            v-if="errors.categoryName"
            id="err-category"
            role="alert"
            class="text-xs text-destructive"
          >
            {{ errors.categoryName }}
          </p>
          <p v-else class="text-xs text-muted-foreground">
            ¿Falta una categoría? Créala desde el botón «Categorías».
          </p>
        </div>

        <div class="space-y-2">
          <Label for="product-price">Precio de venta (S/) *</Label>
          <Input
            id="product-price"
            v-model="form.price"
            type="number"
            step="0.01"
            min="0"
            placeholder="0.00"
            :aria-invalid="!!errors.price"
            aria-describedby="err-price"
          />
          <p v-if="errors.price" id="err-price" role="alert" class="text-xs text-destructive">
            {{ errors.price }}
          </p>
        </div>

        <div class="space-y-2">
          <Label for="product-stock">Stock {{ isEdit ? "" : "inicial " }}*</Label>
          <Input
            id="product-stock"
            v-model="form.stock"
            type="number"
            min="0"
            placeholder="0"
            :aria-invalid="!!errors.stock"
            aria-describedby="err-stock"
          />
          <p v-if="errors.stock" id="err-stock" role="alert" class="text-xs text-destructive">
            {{ errors.stock }}
          </p>
        </div>

        <div class="space-y-2">
          <Label for="product-min-stock">Stock mínimo *</Label>
          <Input
            id="product-min-stock"
            v-model="form.minStock"
            type="number"
            min="0"
            placeholder="10"
            :aria-invalid="!!errors.minStock"
            aria-describedby="err-min-stock"
          />
          <p
            v-if="errors.minStock"
            id="err-min-stock"
            role="alert"
            class="text-xs text-destructive"
          >
            {{ errors.minStock }}
          </p>
          <p v-else class="text-xs text-muted-foreground">
            Alerta cuando el stock baje a este valor.
          </p>
        </div>

        <div class="space-y-2 sm:col-span-2">
          <Label for="product-description">Descripción (opcional)</Label>
          <Input
            id="product-description"
            v-model="form.description"
            placeholder="Detalles del producto"
            :aria-invalid="!!errors.description"
            aria-describedby="err-description"
          />
          <p
            v-if="errors.description"
            id="err-description"
            role="alert"
            class="text-xs text-destructive"
          >
            {{ errors.description }}
          </p>
        </div>

        <DialogFooter class="sm:col-span-2">
          <Button
            type="button"
            variant="outline"
            :disabled="loading"
            @click="open = false"
          >
            Cancelar
          </Button>
          <Button type="submit" :disabled="loading">
            {{ loading ? "Guardando..." : "Guardar" }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
