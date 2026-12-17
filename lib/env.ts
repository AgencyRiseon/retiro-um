import "server-only";
import { createHmac } from "node:crypto";

function obrigatoria(nome: string): string {
  const v = process.env[nome];
  if (!v) throw new Error(`Variável de ambiente ausente: ${nome}. Veja o arquivo .env.example.`);
  return v;
}

export const env = {
  get supabaseUrl() { return obrigatoria("SUPABASE_URL"); },
  get chavePublica() { return obrigatoria("SUPABASE_PUBLISHABLE_KEY"); },
  get chaveSecreta() { return obrigatoria("SUPABASE_SECRET_KEY"); },
  /** Opcional: sem ele, o segredo é derivado da chave secreta, que também só existe no servidor. */
  get conviteSegredo() {
    const v = process.env.CONVITE_SEGREDO;
    if (!v) return createHmac("sha256", obrigatoria("SUPABASE_SECRET_KEY")).update("retiro-um:segredo-dos-convites").digest("hex");
    if (v.length < 32) throw new Error("CONVITE_SEGREDO precisa ter pelo menos 32 caracteres.");
    return v;
  },
  get siteUrl() { return obrigatoria("SITE_URL").replace(/\/+$/, ""); },
};

export const configurado = () => Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_PUBLISHABLE_KEY);
