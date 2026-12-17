"use server";

import { redirect } from "next/navigation";
import { env } from "@/lib/env";
import { formatoValido, hashDoToken } from "@/lib/convite";
import { falhaDeValidacao, falhaDoBanco, type Resultado } from "@/lib/resultado";
import { clienteSecreto } from "@/lib/supabase/secreto";
import { clienteUsuario } from "@/lib/supabase/servidor";
import { esquemaAtivar, esquemaEmail, esquemaEntrar, esquemaNovaSenha } from "@/lib/validacao";

const campos = (f: FormData) => Object.fromEntries(f);

export type Area = "admin" | "participante";

export async function entrar(area: Area, _: Resultado | null, form: FormData): Promise<Resultado> {
  const v = esquemaEntrar.safeParse(campos(form));
  if (!v.success) return falhaDeValidacao(v.error);
  const supabase = await clienteUsuario();
  const { data, error } = await supabase.auth.signInWithPassword({ email: v.data.email, password: v.data.senha });
  if (error) {
    if (error.status === 429) return { ok: false, mensagem: "Muitas tentativas seguidas. Espere alguns minutos e tente de novo." };
    if (error.code === "invalid_credentials") return { ok: false, mensagem: "E-mail ou senha incorretos." };
    console.error("[entrar]", error.code, error.message);
    return { ok: false, mensagem: "Não foi possível entrar agora. Tente de novo em instantes." };
  }
  const { data: perfil } = await supabase.from("perfis").select("papel").eq("id", data.user.id).maybeSingle();
  if (!perfil) {
    await supabase.auth.signOut({ scope: "local" });
    return { ok: false, mensagem: "Esta conta não tem acesso ao sistema. Fale com a organização." };
  }
  if (perfil.papel !== area) {
    await supabase.auth.signOut({ scope: "local" });
    return { ok: false, mensagem: area === "admin"
      ? "Esta entrada é só do administrador. Participantes entram pela página inicial."
      : "Esta entrada é só dos participantes. Use o endereço do painel do administrador." };
  }
  redirect(area === "admin" ? "/adm" : "/central");
}

export async function sair() {
  await (await clienteUsuario()).auth.signOut({ scope: "local" });
  redirect("/");
}
export async function sairDoPainel() {
  await (await clienteUsuario()).auth.signOut({ scope: "local" });
  redirect("/adm/entrar");
}

export async function ativarConta(token: string, _: Resultado | null, form: FormData): Promise<Resultado> {
  if (!formatoValido(token)) return { ok: false, mensagem: "Convite não encontrado. Peça um novo à organização." };
  const v = esquemaAtivar.safeParse(campos(form));
  if (!v.success) return falhaDeValidacao(v.error);

  const secreto = clienteSecreto();
  const hash = hashDoToken(token);
  const consulta = await secreto.rpc("servidor_consultar_convite", { p_token_hash: hash }).maybeSingle<{ situacao: string }>();
  if (consulta.error) return falhaDoBanco(consulta.error);
  const situacao = consulta.data?.situacao ?? "invalido";
  if (situacao !== "valido") return falhaDoBanco({ message: `CONVITE_${situacao.toUpperCase()}` });

  const { data, error } = await secreto.auth.admin.createUser({ email: v.data.email, password: v.data.senha, email_confirm: true });
  if (error) {
    if (error.code === "email_exists") return { ok: false, mensagem: "Confira os campos destacados.", erros: { email: "Este e-mail já está em uso. Informe outro." } };
    if (error.code === "weak_password") return { ok: false, mensagem: "Confira os campos destacados.", erros: { senha: "Senha fraca. Misture letras, números e símbolos." } };
    console.error("[ativar]", error.code, error.message);
    return { ok: false, mensagem: "Não foi possível criar a conta agora. Tente de novo." };
  }

  // O banco confere tudo de novo com o convite travado. Se outra ativação ganhou, desfaz a conta.
  const vinculo = await secreto.rpc("servidor_ativar_convite", { p_token_hash: hash, p_usuario_id: data.user.id, p_email: v.data.email });
  if (vinculo.error) {
    const desfazer = await secreto.auth.admin.deleteUser(data.user.id);
    if (desfazer.error) console.error("[ativar] conta órfã", data.user.id, desfazer.error.message);
    return falhaDoBanco(vinculo.error);
  }

  const supabase = await clienteUsuario();
  const login = await supabase.auth.signInWithPassword({ email: v.data.email, password: v.data.senha });
  redirect(login.error ? "/entrar?aviso=ativada" : "/central?boasvindas=1");
}

export async function pedirNovaSenha(_: Resultado | null, form: FormData): Promise<Resultado> {
  const v = esquemaEmail.safeParse(campos(form));
  if (!v.success) return falhaDeValidacao(v.error);
  const supabase = await clienteUsuario();
  const { error } = await supabase.auth.resetPasswordForEmail(v.data.email, { redirectTo: `${env.siteUrl}/auth/confirmar` });
  if (error?.status === 429) return { ok: false, mensagem: "Muitos pedidos seguidos. Espere alguns minutos e tente de novo." };
  if (error) {
    console.error("[senha]", error.code, error.message);
    return { ok: false, mensagem: "Não foi possível enviar o e-mail agora. Tente de novo em instantes." };
  }
  // A mesma resposta para e-mail existente ou não.
  return { ok: true, mensagem: "Se este e-mail tiver uma conta, você vai receber um link para criar outra senha. Confira também o spam." };
}

export async function salvarNovaSenha(tokenHash: string, _: Resultado | null, form: FormData): Promise<Resultado> {
  const v = esquemaNovaSenha.safeParse(campos(form));
  if (!v.success) return falhaDeValidacao(v.error);
  const supabase = await clienteUsuario();
  if (tokenHash) {
    // O link só é consumido aqui, no envio: pré-visualizações de e-mail não o gastam.
    const { error } = await supabase.auth.verifyOtp({ type: "recovery", token_hash: tokenHash });
    if (error) return { ok: false, codigo: "LINK", mensagem: "Este link venceu ou já foi usado. Peça outro." };
  }
  const { data, error } = await supabase.auth.updateUser({ password: v.data.senha });
  if (error) {
    if (error.code === "same_password") return { ok: false, mensagem: "Confira os campos destacados.", erros: { senha: "Escolha uma senha diferente da atual." } };
    if (error.code === "weak_password") return { ok: false, mensagem: "Confira os campos destacados.", erros: { senha: "Senha fraca. Misture letras, números e símbolos." } };
    console.error("[nova senha]", error.code, error.message);
    return { ok: false, codigo: "LINK", mensagem: "Este link venceu ou já foi usado. Peça outro." };
  }
  const { data: perfil } = await supabase.from("perfis").select("papel").eq("id", data.user.id).maybeSingle();
  await supabase.auth.signOut({ scope: "global" });
  redirect(perfil?.papel === "admin" ? "/adm/entrar?aviso=senha" : "/entrar?aviso=senha");
}
