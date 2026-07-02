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
  // El prototipo Figma se diseña en su tema claro (crema #F3EEE3). Forzamos modo
  // claro para máxima fidelidad visual; el tema oscuro existe pero no se usa aún
  // (se podría reactivar con un toggle en F8). Evita que el SO en oscuro pinte la
  // app con el tema .dark y deje de parecerse al Figma.
  colorMode: {
    preference: "light",
    fallback: "light",
  },
  // Los componentes de shadcn-vue (app/components/ui/) se importan explícitamente
  // (`@/components/ui/...`), así que los excluimos del auto-import de Nuxt para
  // evitar el conflicto de nombres entre index.ts y el .vue del mismo folder.
  components: [{ path: "~/components", ignore: ["**/ui/**"] }],
});
