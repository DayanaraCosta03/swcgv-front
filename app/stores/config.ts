import { API_URL } from "~/constants/api";
import type { UpdateSettingsPayload, ViveroConfig } from "~/types/settings";

/**
 * Configuración del negocio (GET/PUT /settings). El ticket de venta (F5.2) y el
 * dashboard la usan. Se carga al iniciar sesión; `update` (F7.2, solo admin)
 * refresca `config` de inmediato para que el próximo ticket salga actualizado.
 */
export const useConfigStore = defineStore("config", () => {
  const config = ref<ViveroConfig | null>(null);
  const loading = ref(false);
  const submitting = ref(false);
  const error = ref<string | null>(null);

  const authHeaders = (): Record<string, string> => {
    const auth = useAuthStore();
    return auth.token ? { Authorization: `Bearer ${auth.token}` } : {};
  };

  async function load() {
    const auth = useAuthStore();
    if (!auth.token) return;
    loading.value = true;
    try {
      config.value = await $fetch<ViveroConfig>(`${API_URL}/settings`, {
        headers: authHeaders(),
      });
    } finally {
      loading.value = false;
    }
  }

  async function update(payload: UpdateSettingsPayload): Promise<boolean> {
    submitting.value = true;
    error.value = null;
    try {
      config.value = await $fetch<ViveroConfig>(`${API_URL}/settings`, {
        method: "PUT",
        body: payload,
        headers: authHeaders(),
      });
      return true;
    } catch (err: unknown) {
      error.value = extractError(err);
      return false;
    } finally {
      submitting.value = false;
    }
  }

  return { config, loading, submitting, error, load, update };
});

/** Extrae un mensaje de error legible (en español) de un error de $fetch. */
function extractError(err: unknown): string {
  const data = (err as { data?: { message?: string | string[] } })?.data;
  if (data?.message) {
    return Array.isArray(data.message) ? data.message[0]! : data.message;
  }
  return "No se pudo guardar la configuración. Inténtalo de nuevo.";
}
