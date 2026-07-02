import { API_URL } from "~/constants/api";
import type { Category } from "~/types/category";
import type {
  Product,
  ProductListResponse,
  ProductSortBy,
  ProductStats,
  SortOrder,
} from "~/types/product";

export interface ProductFilters {
  search?: string;
  categoryId?: number;
  sortBy: ProductSortBy;
  order: SortOrder;
  page: number;
  limit: number;
}

export interface ProductPayload {
  name: string;
  description?: string;
  price: number;
  stock: number;
  minStock: number;
  categoryName: string;
}

/**
 * Store de inventario (F4.1). Centraliza los datos de productos, categorías y
 * las estadísticas de stock, y expone el CRUD contra la API real. El costo no
 * se edita aquí: lo actualizan las compras (F2.2).
 */
export const useProductsStore = defineStore("products", () => {
  const token = useCookie<string | null>("auth_token");
  const authHeaders = () =>
    token.value ? { Authorization: `Bearer ${token.value}` } : {};

  const items = ref<Product[]>([]);
  const total = ref(0);
  const pages = ref(0);
  const loading = ref(false);
  const stats = ref<ProductStats>({
    total: 0,
    inStock: 0,
    lowStock: 0,
    outOfStock: 0,
  });
  const categories = ref<Category[]>([]);

  async function fetchAll(filters: ProductFilters) {
    loading.value = true;
    try {
      const query: Record<string, string | number> = {
        sortBy: filters.sortBy,
        order: filters.order,
        page: filters.page,
        limit: filters.limit,
      };
      if (filters.search) query.search = filters.search;
      if (filters.categoryId) query.categoryId = filters.categoryId;

      const res = await $fetch<ProductListResponse>(`${API_URL}/products`, {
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
    stats.value = await $fetch<ProductStats>(`${API_URL}/products/stats`, {
      headers: authHeaders(),
    });
  }

  async function fetchCategories() {
    categories.value = await $fetch<Category[]>(`${API_URL}/categories`, {
      headers: authHeaders(),
    });
  }

  async function create(payload: ProductPayload) {
    await $fetch(`${API_URL}/products`, {
      method: "POST",
      body: payload,
      headers: authHeaders(),
    });
  }

  async function update(id: number, payload: Partial<ProductPayload>) {
    await $fetch(`${API_URL}/products/${id}`, {
      method: "PATCH",
      body: payload,
      headers: authHeaders(),
    });
  }

  async function remove(id: number) {
    await $fetch(`${API_URL}/products/${id}`, {
      method: "DELETE",
      headers: authHeaders(),
    });
  }

  async function createCategory(name: string) {
    await $fetch(`${API_URL}/categories`, {
      method: "POST",
      body: { name },
      headers: authHeaders(),
    });
    await fetchCategories();
  }

  async function removeCategory(id: number) {
    await $fetch(`${API_URL}/categories/${id}`, {
      method: "DELETE",
      headers: authHeaders(),
    });
    await fetchCategories();
  }

  return {
    items,
    total,
    pages,
    loading,
    stats,
    categories,
    fetchAll,
    fetchStats,
    fetchCategories,
    create,
    update,
    remove,
    createCategory,
    removeCategory,
  };
});
