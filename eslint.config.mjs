import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypeScript from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTypeScript,
  {
    settings: { next: { rootDir: ["apps/studio/", "apps/storefront/"] } },
    rules: { "@next/next/no-html-link-for-pages": "off" },
  },
  globalIgnores(["**/.next/**", "**/next-env.d.ts"]),
]);
