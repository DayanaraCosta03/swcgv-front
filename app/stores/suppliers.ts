import { API_URL } from "~/constants/api";
import type {
  Supplier,
  SupplierListResponse,
  SupplierStats,
} from "~/types/supplier";

export interface SupplierFilters {
  search?: string;
  page: number;
  limit: number;
}

export interface SupplierPayload {
  name: string;
  phoneNumber?: string;
  ruc?: string;
  email?: string;
  address?: string;
  isActive?: boolean;
}

/**
 * Store de proveedores (F8.1, opción C). Directorio gestionado solo por admin
 * (ruta protegida + mutaciones admin en el back). Las compras (F6.2) ya leen
 * este mismo listado vía GET /suppliers.
 */
export const useSuppliersStore = defineStore("suppliers", () => {
  const token = useCookie<string | null>("auth_token");
  const authHeaders = () =>
    token.value ? { Authorization: `Bearer ${token.value}` } : {};

  const items = ref<Supplier[]>([]);
  const total = ref(0);
  const pages = ref(0);
  const loading = ref(false);
  const stats = ref<SupplierStats>({ total: 0 });

  async function fetchAll(filters: SupplierFilters) {
    loading.value = true;
    try {
      const query: Record<string, string | number> = {
        page: filters.page,
        limit: filters.limit,
      };
      if (filters.search) query.search = filters.search;

      const res = await $fetch<SupplierListResponse>(`${API_URL}/suppliers`, {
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
    stats.value = await $fetch<SupplierStats>(`${API_URL}/suppliers/stats`, {
      headers: authHeaders(),
    });
  }

  async function create(payload: SupplierPayload) {
    await $fetch(`${API_URL}/suppliers`, {
      method: "POST",
      body: payload,
      headers: authHeaders(),
    });
  }

  async function update(id: number, payload: Partial<SupplierPayload>) {
    await $fetch(`${API_URL}/suppliers/${id}`, {
      method: "PATCH",
      body: payload,
      headers: authHeaders(),
    });
  }

  async function remove(id: number) {
    await $fetch(`${API_URL}/suppliers/${id}`, {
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
