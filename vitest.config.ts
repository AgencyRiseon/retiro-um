import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL(".", import.meta.url));
export default defineConfig({
  resolve: { alias: { "@": raiz, "server-only": `${raiz}testes/vazio.ts` } },
  test: { include: ["testes/**/*.test.ts"], env: { CONVITE_SEGREDO: "apenas-para-testes-automatizados-0123456789", SITE_URL: "http://localhost:3000" } },
});
