<script setup lang="ts">
import { onBeforeRouteLeave, type RouteLocationRaw } from "vue-router";
import { Building2Icon, SaveIcon } from "@lucide/vue";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import ConfirmDialog from "@/components/common/ConfirmDialog.vue";
import type { UpdateSettingsPayload } from "~/types/settings";

definePageMeta({ layout: "private", middleware: "admin" });

const config = useConfigStore();
const toast = useToast();

interface Form {
  businessName: string;
  ruc: string;
  phone: string;
  address: string;
  email: string;
}

const form = reactive<Form>({
  businessName: "",
  ruc: "",
  phone: "",
  address: "",
  email: "",
});
const baseline = ref<Form>({ ...form });
const errors = ref<Record<string, string>>({});

function fillFrom(source: {
  businessName?: string;
  ruc?: string | null;
  phone?: string | null;
  address?: string | null;
  email?: string | null;
}) {
  form.businessName = source.businessName ?? "";
  form.ruc = source.ruc ?? "";
  form.phone = source.phone ?? "";
  form.address = source.address ?? "";
  form.email = source.email ?? "";
  baseline.value = { ...form };
}

onMounted(async () => {
  if (!config.config) await config.load();
  if (config.config) fillFrom(config.config);
});

const dirty = computed(
  () =>
    form.businessName !== baseline.value.businessName ||
    form.ruc !== baseline.value.ruc ||
    form.phone !== baseline.value.phone ||
    form.address !== baseline.value.address ||
    form.email !== baseline.value.email,
);

function validate(): boolean {
  const e: Record<string, string> = {};
  if (!form.businessName.trim()) {
    e.businessName = "El nombre del negocio es requerido.";
  } else if (form.businessName.trim().length > 150) {
    e.businessName = "Máximo 150 caracteres.";
  }
  if (form.ruc.trim() && !/^\d{11}$/.test(form.ruc.trim())) {
    e.ruc = "El RUC debe tener exactamente 11 dígitos.";
  }
  if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
    e.email = "El correo electrónico no es válido.";
  }
  errors.value = e;
  return Object.keys(e).length === 0;
}

async function save() {
  if (!validate()) return;
  const payload: UpdateSettingsPayload = { businessName: form.businessName.trim() };
  if (form.ruc.trim()) payload.ruc = form.ruc.trim();
  if (form.phone.trim()) payload.phone = form.phone.trim();
  if (form.address.trim()) payload.address = form.address.trim();
  if (form.email.trim()) payload.email = form.email.trim();

  if (await config.update(payload)) {
    if (config.config) fillFrom(config.config); // nuevo baseline = ya guardado
    toast.add({ title: "Configuración guardada exitosamente", color: "success" });
  } else {
    toast.add({ title: config.error ?? "No se pudo guardar", color: "error" });
  }
}

// --- Aviso de cambios sin guardar al abandonar la página ---
const leaveDialog = ref(false);
const pendingRoute = ref<RouteLocationRaw | null>(null);
const allowLeave = ref(false);

onBeforeRouteLeave((to) => {
  if (!dirty.value || allowLeave.value) return true;
  pendingRoute.value = to.fullPath;
  leaveDialog.value = true;
  return false;
});

function confirmLeave() {
  allowLeave.value = true;
  leaveDialog.value = false;
  if (pendingRoute.value) navigateTo(pendingRoute.value);
}
</script>

<template>
  <div class="space-y-6">
    <div>
      <h1 class="text-2xl font-bold sm:text-3xl">Configuración del Sistema</h1>
      <p class="text-sm text-muted-foreground">
        Personaliza los datos de tu vivero. Aparecen en el ticket de venta.
      </p>
    </div>

    <div class="max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle class="flex items-center gap-2 text-base sm:text-lg">
            <Building2Icon class="size-5" />
            Información del negocio
          </CardTitle>
          <CardDescription>Datos generales del vivero.</CardDescription>
        </CardHeader>
        <CardContent>
          <form class="grid grid-cols-1 gap-4 sm:grid-cols-2" @submit.prevent="save">
            <div class="space-y-2 sm:col-span-2">
              <Label for="cfg-name">Nombre del negocio *</Label>
              <Input
                id="cfg-name"
                v-model="form.businessName"
                placeholder="Vivero La Huerta"
                :aria-invalid="!!errors.businessName"
                aria-describedby="err-name"
              />
              <p v-if="errors.businessName" id="err-name" role="alert" class="text-xs text-destructive">
                {{ errors.businessName }}
              </p>
            </div>

            <div class="space-y-2">
              <Label for="cfg-ruc">RUC</Label>
              <Input
                id="cfg-ruc"
                v-model="form.ruc"
                inputmode="numeric"
                placeholder="11 dígitos"
                :aria-invalid="!!errors.ruc"
                aria-describedby="err-ruc"
              />
              <p v-if="errors.ruc" id="err-ruc" role="alert" class="text-xs text-destructive">
                {{ errors.ruc }}
              </p>
            </div>

            <div class="space-y-2">
              <Label for="cfg-phone">Teléfono</Label>
              <Input id="cfg-phone" v-model="form.phone" placeholder="Ej. 987 654 321" />
            </div>

            <div class="space-y-2 sm:col-span-2">
              <Label for="cfg-address">Dirección</Label>
              <Input id="cfg-address" v-model="form.address" placeholder="Av. Los Jardines 123" />
            </div>

            <div class="space-y-2 sm:col-span-2">
              <Label for="cfg-email">Correo electrónico</Label>
              <Input
                id="cfg-email"
                v-model="form.email"
                type="email"
                placeholder="contacto@vivero.pe"
                :aria-invalid="!!errors.email"
                aria-describedby="err-email"
              />
              <p v-if="errors.email" id="err-email" role="alert" class="text-xs text-destructive">
                {{ errors.email }}
              </p>
            </div>

            <div class="flex items-center gap-3 pt-2 sm:col-span-2">
              <Button type="submit" size="lg" :disabled="config.submitting || !dirty">
                <SaveIcon class="mr-2 size-5" />
                {{ config.submitting ? "Guardando…" : "Guardar configuración" }}
              </Button>
              <span v-if="dirty" class="text-xs text-muted-foreground">Hay cambios sin guardar.</span>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>

    <!-- Confirmación al abandonar con cambios sin guardar -->
    <ConfirmDialog
      v-model:open="leaveDialog"
      title="Cambios sin guardar"
      description="Tienes cambios sin guardar en la configuración. Si sales ahora, se perderán."
      confirm-label="Salir sin guardar"
      cancel-label="Seguir editando"
      @confirm="confirmLeave"
    />
  </div>
</template>
