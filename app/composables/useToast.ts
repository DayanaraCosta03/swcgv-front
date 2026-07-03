export type ToastColor = "success" | "error" | "warning" | "info";

export interface ToastInput {
  title: string;
  description?: string;
  color?: ToastColor;
  /** Milisegundos antes de auto-cerrar. 0 = no se cierra solo. */
  timeout?: number;
}

export interface ToastItem extends Required<Omit<ToastInput, "timeout">> {
  id: number;
  timeout: number;
}

// Cola global compartida entre todas las llamadas a useToast() (singleton a
// nivel de módulo). El <CommonToaster> la renderiza una sola vez en app.vue.
const toasts = ref<ToastItem[]>([]);
let nextId = 0;

/**
 * Toast propio que reemplaza al `useToast` de @nuxt/ui (retirado en F8.1).
 * Conserva la misma firma `add({ title, description, color })` para no tener
 * que tocar los ~15 componentes que ya lo usaban.
 */
export function useToast() {
  function add(input: ToastInput) {
    const id = ++nextId;
    const item: ToastItem = {
      id,
      title: input.title,
      description: input.description ?? "",
      color: input.color ?? "info",
      timeout: input.timeout ?? 4000,
    };
    toasts.value = [...toasts.value, item];
    if (item.timeout > 0) {
      setTimeout(() => remove(id), item.timeout);
    }
    return id;
  }

  function remove(id: number) {
    toasts.value = toasts.value.filter((t) => t.id !== id);
  }

  return { add, remove, toasts };
}
