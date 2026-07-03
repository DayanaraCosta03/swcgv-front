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
import type { Client } from "~/types/client";
import type { ClientPayload } from "~/stores/clients";

const props = defineProps<{ client?: Client | null }>();
const emit = defineEmits<{ saved: [] }>();
const open = defineModel<boolean>("open", { default: false });

const clientsStore = useClientsStore();
const toast = useToast();

const isEdit = computed(() => !!props.client);
const loading = ref(false);

const schema = z.object({
  name: z
    .string("El nombre es requerido")
    .trim()
    .min(1, "El nombre es requerido")
    .max(150, "Máximo 150 caracteres"),
  dni: z
    .string()
    .regex(/^\d{8}$/, "El DNI debe tener exactamente 8 dígitos")
    .optional(),
  phoneNumber: z
    .string()
    .regex(/^\d{6,15}$/, "El teléfono debe tener entre 6 y 15 dígitos")
    .optional(),
  email: z.email("Correo electrónico no válido").optional(),
  address: z.string().max(255, "Máximo 255 caracteres").optional(),
  notes: z.string().max(500, "Máximo 500 caracteres").optional(),
  isActive: z.boolean(),
});

const form = reactive<{
  name: string;
  dni: string;
  phoneNumber: string;
  email: string;
  address: string;
  notes: string;
  status: "active" | "inactive";
}>({
  name: "",
  dni: "",
  phoneNumber: "",
  email: "",
  address: "",
  notes: "",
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
  form.name = props.client?.name ?? "";
  form.dni = props.client?.dni ?? "";
  form.phoneNumber = props.client?.phoneNumber ?? "";
  form.email = props.client?.email ?? "";
  form.address = props.client?.address ?? "";
  form.notes = props.client?.notes ?? "";
  form.status = props.client
    ? props.client.isActive
      ? "active"
      : "inactive"
    : "active";
});

async function onSubmit() {
  clearErrors();
  const parsed = schema.safeParse({
    name: form.name,
    dni: opt(form.dni),
    phoneNumber: opt(form.phoneNumber),
    email: opt(form.email),
    address: opt(form.address),
    notes: opt(form.notes),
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

  const payload: ClientPayload = parsed.data;

  loading.value = true;
  try {
    if (isEdit.value) {
      await clientsStore.update(props.client!.id, payload);
    } else {
      await clientsStore.create(payload);
    }
    toast.add({
      title: isEdit.value ? "Cliente actualizado" : "Cliente creado",
      color: "success",
    });
    open.value = false;
    emit("saved");
  } catch (error) {
    toast.add({
      title: "No se pudo guardar el cliente",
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
          isEdit ? "Editar cliente" : "Nuevo cliente"
        }}</DialogTitle>
        <DialogDescription>
          Completa los datos del cliente. Los campos con * son obligatorios.
        </DialogDescription>
      </DialogHeader>

      <form
        class="grid grid-cols-1 gap-4 sm:grid-cols-2"
        @submit.prevent="onSubmit"
      >
        <div class="space-y-2 sm:col-span-2">
          <Label for="client-name">Nombre *</Label>
          <Input
            id="client-name"
            v-model="form.name"
            placeholder="Ej. Juan Pérez"
            :aria-invalid="!!errors.name"
            aria-describedby="err-client-name"
          />
          <p
            v-if="errors.name"
            id="err-client-name"
            role="alert"
            class="text-xs text-destructive"
          >
            {{ errors.name }}
          </p>
        </div>

        <div class="space-y-2">
          <Label for="client-dni">DNI</Label>
          <Input
            id="client-dni"
            v-model="form.dni"
            inputmode="numeric"
            maxlength="8"
            placeholder="12345678"
            :aria-invalid="!!errors.dni"
            aria-describedby="err-client-dni"
          />
          <p
            v-if="errors.dni"
            id="err-client-dni"
            role="alert"
            class="text-xs text-destructive"
          >
            {{ errors.dni }}
          </p>
        </div>

        <div class="space-y-2">
          <Label for="client-phone">Teléfono</Label>
          <Input
            id="client-phone"
            v-model="form.phoneNumber"
            inputmode="numeric"
            placeholder="987654321"
            :aria-invalid="!!errors.phoneNumber"
            aria-describedby="err-client-phone"
          />
          <p
            v-if="errors.phoneNumber"
            id="err-client-phone"
            role="alert"
            class="text-xs text-destructive"
          >
            {{ errors.phoneNumber }}
          </p>
        </div>

        <div class="space-y-2 sm:col-span-2">
          <Label for="client-email">Correo electrónico</Label>
          <Input
            id="client-email"
            v-model="form.email"
            type="email"
            placeholder="cliente@ejemplo.com"
            :aria-invalid="!!errors.email"
            aria-describedby="err-client-email"
          />
          <p
            v-if="errors.email"
            id="err-client-email"
            role="alert"
            class="text-xs text-destructive"
          >
            {{ errors.email }}
          </p>
        </div>

        <div class="space-y-2 sm:col-span-2">
          <Label for="client-address">Dirección</Label>
          <Input
            id="client-address"
            v-model="form.address"
            placeholder="Av. Larco 123, Trujillo"
            :aria-invalid="!!errors.address"
            aria-describedby="err-client-address"
          />
          <p
            v-if="errors.address"
            id="err-client-address"
            role="alert"
            class="text-xs text-destructive"
          >
            {{ errors.address }}
          </p>
        </div>

        <div class="space-y-2 sm:col-span-2">
          <Label for="client-notes">Notas</Label>
          <Input
            id="client-notes"
            v-model="form.notes"
            placeholder="Preferencias, observaciones..."
            :aria-invalid="!!errors.notes"
            aria-describedby="err-client-notes"
          />
          <p
            v-if="errors.notes"
            id="err-client-notes"
            role="alert"
            class="text-xs text-destructive"
          >
            {{ errors.notes }}
          </p>
        </div>

        <div class="space-y-2 sm:col-span-2">
          <Label for="client-status">Estado</Label>
          <Select v-model="form.status">
            <SelectTrigger id="client-status" class="w-full">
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
