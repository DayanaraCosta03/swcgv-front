import { API_URL } from "~/constants/api";
import type { ViveroConfig } from "~/types/settings";

/**
 * Configuración del negocio (GET /settings). El ticket de venta (F5.2) la usa.
 * Se carga al iniciar sesión.
 */
export const useConfigStore = defineStore("config", () => {
  const config = ref<ViveroConfig | null>(null);
  const loading = ref(false);

  async function load() {
    const auth = useAuthStore();
    if (!auth.token) return;
    loading.value = true;
    try {
      config.value = await $fetch<ViveroConfig>(`${API_URL}/settings`, {
        headers: { Authorization: `Bearer ${auth.token}` },
      });
    } finally {
      loading.value = false;
    }
  }

  return { config, loading, load };
});
