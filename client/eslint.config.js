import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";
import { defineConfig, globalIgnores } from "eslint/config";

export default defineConfig([
  globalIgnores(["dist", ".next", "out", "next-env.d.ts"]),
  {
    files: ["**/*.{ts,tsx}"],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
    ],
    languageOptions: {
      globals: globals.browser,
    },
    rules: {
      "react-hooks/set-state-in-effect": "off",
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { "argsIgnorePattern": "^_", "varsIgnorePattern": "^_" },
      ],
      // FE không được truy cập CSDL trực tiếp: mọi dữ liệu đi qua Laravel API (apiClient).
      // [Thuyết trình slide 5] Cấm frontend import thư viện nghiệp vụ/CSDL (ranh giới FE/BE)
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["mysql2", "mysql2/*", "mysql", "pg", "pg/*"],
              message: "Không truy cập CSDL từ FE — hãy gọi Laravel API qua '@/api'.",
            },
          ],
        },
      ],
    },
  },
]);
