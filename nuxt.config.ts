import tailwindcss from "@tailwindcss/vite";

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: "2025-07-15",
  devtools: { enabled: false },
  modules: [
    "@nuxt/a11y",
    "@nuxt/image",
    "@nuxt/hints",
    "@nuxt/eslint",
    "@pinia/nuxt",
  ],
  css: ["~/assets/css/main.css"],
  // Integración de Tailwind v4 vía su plugin de Vite. Antes la aportaba @nuxt/ui
  // (retirado en F8.1); al quitarlo hay que declararla explícitamente.
  vite: {
    plugins: [tailwindcss()],
  },
  // Los componentes de shadcn-vue (app/components/ui/) se importan explícitamente
  // (`@/components/ui/...`), así que los excluimos del auto-import de Nuxt para
  // evitar el conflicto de nombres entre index.ts y el .vue del mismo folder.
  components: [{ path: "~/components", ignore: ["**/ui/**"] }],
});
