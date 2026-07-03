import { API_URL } from "~/constants/api";
import type { Client, ClientListResponse, ClientStats } from "~/types/client";

export interface ClientFilters {
  search?: string;
  page: number;
  limit: number;
}

export interface ClientPayload {
  name: string;
  phoneNumber?: string;
  dni?: string;
  email?: string;
  address?: string;
  notes?: string;
  isActive?: boolean;
}

/**
 * Store de clientes (F8.1, opción C). Directorio de clientes gestionado por
 * admin; las mutaciones (POST/PATCH/DELETE) son solo-admin en el back. El POS
 * sigue capturando clientes con buscar-o-crear dentro de la venta (F5.2), sin
 * pasar por aquí.
 */
export const useClientsStore = defineStore("clients", () => {
  const token = useCookie<string | null>("auth_token");
  const authHeaders = () =>
    token.value ? { Authorization: `Bearer ${token.value}` } : {};

  const items = ref<Client[]>([]);
  const total = ref(0);
  const pages = ref(0);
  const loading = ref(false);
  const stats = ref<ClientStats>({ total: 0 });

  async function fetchAll(filters: ClientFilters) {
    loading.value = true;
    try {
      const query: Record<string, string | number> = {
        page: filters.page,
        limit: filters.limit,
      };
      if (filters.search) query.search = filters.search;

      const res = await $fetch<ClientListResponse>(`${API_URL}/clients`, {
        query,
        headers: authHeaders(),
      });
      items.value = res.items;
      total.value = res.total;
      pages.value = res.pages;
    } finally {
      loading.value = false;
    }
  }

  async function fetchStats() {
    stats.value = await $fetch<ClientStats>(`${API_URL}/clients/stats`, {
      headers: authHeaders(),
    });
  }

  async function create(payload: ClientPayload) {
    await $fetch(`${API_URL}/clients`, {
      method: "POST",
      body: payload,
      headers: authHeaders(),
    });
  }

  async function update(id: number, payload: Partial<ClientPayload>) {
    await $fetch(`${API_URL}/clients/${id}`, {
      method: "PATCH",
      body: payload,
      headers: authHeaders(),
    });
  }

  async function remove(id: number) {
    await $fetch(`${API_URL}/clients/${id}`, {
      method: "DELETE",
      headers: authHeaders(),
    });
  }

  return {
    items,
    total,
    pages,
    loading,
    stats,
    fetchAll,
    fetchStats,
    create,
    update,
    remove,
  };
});
