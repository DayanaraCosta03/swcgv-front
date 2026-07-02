// @nuxt/eslint genera la config base en .nuxt/eslint.config.mjs (via `nuxt prepare`).
// Aquí la extendemos con reglas propias del proyecto.
import withNuxt from "./.nuxt/eslint.config.mjs";

export default withNuxt(
  {
    // Componentes de shadcn-vue: generados por su CLI, se tratan como vendored.
    ignores: ["app/components/ui/**"],
  },
  {
    rules: {
      // El proyecto usa componentes de una sola palabra de @nuxt/ui y páginas Nuxt.
      "vue/multi-word-component-names": "off",
    },
  },
);
