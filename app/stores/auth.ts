import { API_URL } from "~/constants/api";
import type { ResponseAuthLogin, User } from "~/types/auth";

/**
 * Store de autenticación. Las cookies (`auth_token`, `user_info`) son la fuente
 * de verdad para SSR; el middleware auth.global lee `auth_token`.
 */
export const useAuthStore = defineStore("auth", () => {
  const token = useCookie<string | null>("auth_token", { default: () => null });
  const user = useCookie<User | null>("user_info", { default: () => null });

  const isAuthenticated = computed(() => Boolean(token.value));
  const isAdmin = computed(() => user.value?.role === "admin");

  async function login(email: string, password: string) {
    const res = await $fetch<ResponseAuthLogin>(`${API_URL}/auth/login`, {
      method: "POST",
      body: { email, password },
    });
    token.value = res.token;
    user.value = res.user;
    return res;
  }

  async function logout() {
    token.value = null;
    user.value = null;
    await navigateTo("/");
  }

  return { token, user, isAuthenticated, isAdmin, login, logout };
});
