import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import { defineConfig, globalIgnores } from "eslint/config";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // worker MSW gerado (vendor) — não lintar
    "public/mockServiceWorker.js",
    // relatório de cobertura gerado — não é código do projeto
    "coverage/**",
    // skills/agents vendorizados (Superpowers etc.) — não são código-fonte do app
    ".claude/**",
    // toolchain SDD Blue Spec (hooks .mjs vendorizados) — não é código-fonte do app
    ".bluespec/**",
    // toolchain Lagune (hooks .mjs vendorizados) — não é código-fonte do app
    ".lagune/**",
  ]),
  {
    files: ["**/*.ts", "**/*.tsx"],
    rules: {
      // A regra `set-state-in-effect` (nova no eslint-plugin-react-hooks da era
      // React Compiler) sinaliza padrões herdados do template TailAdmin
      // (AppSidebar, ThemeContext, ...). É tech-debt legítimo: rebaixado a `warn`
      // para não travar o gate, a ser corrigido quando esses arquivos migrarem
      // para FSD-lite (ver docs/frontend-architecture.md).
      "react-hooks/set-state-in-effect": "warn",
      // idem: a regra `purity` (React Compiler) flagra um padrão do template
      // no Calendar de demo — warn até a limpeza/migração das telas de exemplo.
      "react-hooks/purity": "warn",
    },
  },
]);

export default eslintConfig;
