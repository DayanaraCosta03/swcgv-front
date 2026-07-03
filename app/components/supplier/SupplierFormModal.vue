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
import type { Supplier } from "~/types/supplier";
import type { SupplierPayload } from "~/stores/suppliers";

const props = defineProps<{ supplier?: Supplier | null }>();
const emit = defineEmits<{ saved: [] }>();
const open = defineModel<boolean>("open", { default: false });

const suppliersStore = useSuppliersStore();
const toast = useToast();

const isEdit = computed(() => !!props.supplier);
const loading = ref(false);

const schema = z.object({
  name: z
    .string("El nombre es requerido")
    .trim()
    .min(1, "El nombre es requerido")
    .max(100, "Máximo 100 caracteres"),
  ruc: z
    .string()
    .regex(/^\d{11}$/, "El RUC debe tener exactamente 11 dígitos")
    .optional(),
  phoneNumber: z
    .string()
    .regex(/^\d{6,15}$/, "El teléfono debe tener entre 6 y 15 dígitos")
    .optional(),
  email: z.email("Correo electrónico no válido").optional(),
  address: z.string().max(500, "Máximo 500 caracteres").optional(),
  isActive: z.boolean(),
});

const form = reactive<{
  name: string;
  ruc: string;
  phoneNumber: string;
  email: string;
  address: string;
  status: "active" | "inactive";
}>({
  name: "",
  ruc: "",
  phoneNumber: "",
  email: "",
  address: "",
  status: "active",
});
const errors = ref<Record<string, string>>({});

// Un opcional vacío se envía como undefined (no como "") para no chocar con las
// validaciones de longitud del back ni guardar cadenas vacías.
const opt = (v: string): string | undefined => {
  const t = v.trim();
  return t === "" ? undefined : t;
};

const clearErrors = () => {
  errors.value = {};
};

watch(open, (isOpen) => {
  if (!isOpen) return;
  clearErrors();
  form.name = props.supplier?.name ?? "";
  form.ruc = props.supplier?.ruc ?? "";
  form.phoneNumber = props.supplier?.phoneNumber ?? "";
  form.email = props.supplier?.email ?? "";
  form.address = props.supplier?.address ?? "";
  form.status = props.supplier
    ? props.supplier.isActive
      ? "active"
      : "inactive"
    : "active";
});

async function onSubmit() {
  clearErrors();
  const parsed = schema.safeParse({
    name: form.name,
    ruc: opt(form.ruc),
    phoneNumber: opt(form.phoneNumber),
    email: opt(form.email),
    address: opt(form.address),
    isActive: form.status === "active",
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

  const payload: SupplierPayload = parsed.data;

  loading.value = true;
  try {
    if (isEdit.value) {
      await suppliersStore.update(props.supplier!.id, payload);
    } else {
      await suppliersStore.create(payload);
    }
    toast.add({
      title: isEdit.value ? "Proveedor actualizado" : "Proveedor creado",
      color: "success",
    });
    open.value = false;
    emit("saved");
  } catch (error) {
    toast.add({
      title: "No se pudo guardar el proveedor",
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
          isEdit ? "Editar proveedor" : "Nuevo proveedor"
        }}</DialogTitle>
        <DialogDescription>
          Completa los datos del proveedor. Los campos con * son obligatorios.
        </DialogDescription>
      </DialogHeader>

      <form
        class="grid grid-cols-1 gap-4 sm:grid-cols-2"
        @submit.prevent="onSubmit"
      >
        <div class="space-y-2 sm:col-span-2">
          <Label for="supplier-name">Nombre *</Label>
          <Input
            id="supplier-name"
            v-model="form.name"
            placeholder="Ej. Vivero El Sol"
            :aria-invalid="!!errors.name"
            aria-describedby="err-supplier-name"
          />
          <p
            v-if="errors.name"
            id="err-supplier-name"
            role="alert"
            class="text-xs text-destructive"
          >
            {{ errors.name }}
          </p>
        </div>

        <div class="space-y-2">
          <Label for="supplier-ruc">RUC</Label>
          <Input
            id="supplier-ruc"
            v-model="form.ruc"
            inputmode="numeric"
            maxlength="11"
            placeholder="20123456789"
            :aria-invalid="!!errors.ruc"
            aria-describedby="err-supplier-ruc"
          />
          <p
            v-if="errors.ruc"
            id="err-supplier-ruc"
            role="alert"
            class="text-xs text-destructive"
          >
            {{ errors.ruc }}
          </p>
        </div>

        <div class="space-y-2">
          <Label for="supplier-phone">Teléfono</Label>
          <Input
            id="supplier-phone"
            v-model="form.phoneNumber"
            inputmode="numeric"
            placeholder="987654321"
            :aria-invalid="!!errors.phoneNumber"
            aria-describedby="err-supplier-phone"
          />
          <p
            v-if="errors.phoneNumber"
            id="err-supplier-phone"
            role="alert"
            class="text-xs text-destructive"
          >
            {{ errors.phoneNumber }}
          </p>
        </div>

        <div class="space-y-2 sm:col-span-2">
          <Label for="supplier-email">Correo electrónico</Label>
          <Input
            id="supplier-email"
            v-model="form.email"
            type="email"
            placeholder="ventas@proveedor.com"
            :aria-invalid="!!errors.email"
            aria-describedby="err-supplier-email"
          />
          <p
            v-if="errors.email"
            id="err-supplier-email"
            role="alert"
            class="text-xs text-destructive"
          >
            {{ errors.email }}
          </p>
        </div>

        <div class="space-y-2 sm:col-span-2">
          <Label for="supplier-address">Dirección</Label>
          <Input
            id="supplier-address"
            v-model="form.address"
            placeholder="Carretera Industrial Km 5, Trujillo"
            :aria-invalid="!!errors.address"
            aria-describedby="err-supplier-address"
          />
          <p
            v-if="errors.address"
            id="err-supplier-address"
            role="alert"
            class="text-xs text-destructive"
          >
            {{ errors.address }}
          </p>
        </div>

        <div class="space-y-2 sm:col-span-2">
          <Label for="supplier-status">Estado</Label>
          <Select v-model="form.status">
            <SelectTrigger id="supplier-status" class="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="active">Activo</SelectItem>
              <SelectItem value="inactive">Inactivo</SelectItem>
            </SelectContent>
          </Select>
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
