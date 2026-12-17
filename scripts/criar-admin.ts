/**
 * Cria uma conta de administrador. Roda só no computador de quem tem a chave secreta:
 *   npm run criar-admin
 * Não existe nenhuma tela ou rota pública que faça isto.
 */
import { createClient } from "@supabase/supabase-js";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";

const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {
  console.error("Preencha SUPABASE_URL e SUPABASE_SECRET_KEY no arquivo .env.local.");
  process.exit(1);
}
let oculto = false;
const saida = new Writable({ write(t, c, pronto) { if (!oculto) process.stdout.write(t, c); pronto(); } });
const leitor = createInterface({ input: process.stdin, output: saida, terminal: true });
async function senhaOculta(pergunta: string) {
  process.stdout.write(pergunta);
  oculto = true;
  const r = await leitor.question("");
  oculto = false;
  process.stdout.write("\n");
  return r;
}

async function principal() {
  const nome = (await leitor.question("Nome completo: ")).trim();
  const email = (await leitor.question("E-mail: ")).trim().toLowerCase();
  const senha = await senhaOculta("Senha (mínimo 10 caracteres, não aparece na tela): ");
  if (nome.length < 3 || !/^\S+@\S+\.\S+$/.test(email)) throw new Error("Nome ou e-mail inválido.");
  if (senha.length < 10) throw new Error("A senha precisa ter pelo menos 10 caracteres.");
  if (senha !== (await senhaOculta("Repita a senha: "))) throw new Error("As senhas não são iguais.");

  const supabase = createClient(SUPABASE_URL!, SUPABASE_SECRET_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await supabase.auth.admin.createUser({ email, password: senha, email_confirm: true });
  if (error) throw new Error(`Não foi possível criar a conta: ${error.message}`);
  const perfil = await supabase.rpc("servidor_criar_admin", { p_usuario_id: data.user.id, p_nome: nome });
  if (perfil.error) {
    await supabase.auth.admin.deleteUser(data.user.id);
    throw new Error(`Não foi possível criar o perfil: ${perfil.error.message}`);
  }
  console.log(`Administrador criado: ${email}. Entre em /entrar.`);
}
principal().catch((e) => { console.error(e.message); process.exitCode = 1; }).finally(() => leitor.close());
