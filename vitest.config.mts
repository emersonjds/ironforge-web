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
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      exclude: [
        "src/**/*.d.ts",
        "src/**/*.{test,spec}.{ts,tsx}",
        "src/test/**",
        "src/shared/lib/msw/**",
        "src/app/layout.tsx",
        "src/app/not-found.tsx",
        "src/app/**/page.tsx",
        "src/app/\\(full-width-pages\\)/**/layout.tsx",
        "src/icons/index.tsx",
        "src/hooks/useGoBack.ts",
        "src/hooks/useModal.ts",
        "src/components/common/ChartTab.tsx",
        "src/components/common/ComponentCard.tsx",
        "src/components/common/PageBreadCrumb.tsx",
        "src/components/form/Form.tsx",
        "src/components/form/MultiSelect.tsx",
        "src/components/form/form-elements/**",
        "src/components/form/group-input/PhoneInput.tsx",
        "src/components/form/input/FileInput.tsx",
        "src/components/form/input/RadioSm.tsx",
        "src/components/form/switch/Switch.tsx",
        "src/components/ui/avatar/**",
        "src/components/ui/images/**",
        "src/components/ui/video/**",
      ],
      thresholds: {
        statements: 90,
        branches: 90,
        functions: 90,
        lines: 90,
      },
    },
  },
});
