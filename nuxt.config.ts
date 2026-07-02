// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: "2025-07-15",
  devtools: { enabled: false },
  modules: [
    "@nuxt/a11y",
    "@nuxt/ui",
    "@nuxt/image",
    "@nuxt/hints",
    "@nuxt/eslint",
    "@pinia/nuxt",
  ],
  css: ["~/assets/css/main.css"],
  // Los componentes de shadcn-vue (app/components/ui/) se importan explícitamente
  // (`@/components/ui/...`), así que los excluimos del auto-import de Nuxt para
  // evitar el conflicto de nombres entre index.ts y el .vue del mismo folder.
  components: [{ path: "~/components", ignore: ["**/ui/**"] }],
});
