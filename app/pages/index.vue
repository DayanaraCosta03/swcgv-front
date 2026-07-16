<script setup lang="ts">
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

definePageMeta({ layout: false });

const auth = useAuthStore();
const config = useConfigStore();
const router = useRouter();

const email = ref("");
const password = ref("");
const error = ref("");
const loading = ref(false);

const isValidEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

async function onSubmit() {
  error.value = "";
  if (!isValidEmail(email.value)) {
    error.value = "Ingresa un correo válido.";
    return;
  }
  if (!password.value) {
    error.value = "Ingresa tu contraseña.";
    return;
  }

  loading.value = true;
  try {
    await auth.login(email.value, password.value);
    await config.load();
    await router.push("/dashboard");
  } catch {
    error.value = "Credenciales inválidas. Verifica e intenta de nuevo.";
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <main class="flex min-h-screen items-center justify-center bg-background p-4">
    <div class="w-full max-w-md">
      <!-- Brand -->
      <div class="mb-6 flex flex-col items-center">
        <div
          class="mb-3 flex size-24 items-center justify-center overflow-hidden rounded-full border-2 border-primary/20 bg-white shadow-md"
        >
          <img
            src="/images/logo-vivero.webp"
            alt="Logo Vivero La Huerta"
            class="size-full scale-125 object-contain"
          >
        </div>
        <h1
          class="font-brand text-2xl font-extrabold tracking-wide text-foreground"
        >
          VIVERO LA HUERTA
        </h1>
        <p class="text-sm text-muted-foreground">SISTEMA INTEGRAL</p>
      </div>

      <!-- Card de login -->
      <div class="rounded-xl border border-border bg-card p-6 shadow-sm">
        <h2 class="mb-1 text-xl font-medium text-card-foreground">
          Inicia sesión
        </h2>
        <p class="mb-5 text-sm text-muted-foreground">
          Ingresa tus credenciales para acceder.
        </p>

        <form class="space-y-4" novalidate @submit.prevent="onSubmit">
          <div class="space-y-1.5">
            <Label for="email">Correo</Label>
            <Input
              id="email"
              v-model="email"
              type="email"
              autocomplete="email"
              placeholder="tucorreo@ejemplo.com"
              required
            />
          </div>

          <div class="space-y-1.5">
            <Label for="password">Contraseña</Label>
            <Input
              id="password"
              v-model="password"
              type="password"
              autocomplete="current-password"
              placeholder="••••••••"
              required
            />
          </div>

          <p
            v-if="error"
            class="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive"
            role="alert"
          >
            {{ error }}
          </p>

          <Button type="submit" class="w-full" :disabled="loading">
            {{ loading ? "Ingresando…" : "Iniciar sesión" }}
          </Button>
        </form>
      </div>
    </div>
  </main>
</template>
