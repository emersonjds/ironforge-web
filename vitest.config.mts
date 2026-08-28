import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import svgr from "vite-plugin-svgr";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // next.config.ts carrega .svg com @svgr/webpack, ou seja, o import é um
  // componente. Sem o equivalente aqui, todo teste que renderize um ícone
  // quebra ao usar a data URI como nome de elemento.
  plugins: [svgr({ include: "**/*.svg" }), react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
    css: false,
  },
});
