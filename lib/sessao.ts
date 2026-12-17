import "server-only";
import { connection } from "next/server";
import { cache } from "react";
import { redirect } from "next/navigation";
import { clienteUsuario } from "@/lib/supabase/servidor";
import { configurado } from "@/lib/env";

export type Perfil = { id: string; papel: "admin" | "participante"; nome: string; ativo: boolean };

export const obterPerfil = cache(async (): Promise<Perfil | null> => {
  await connection();
  if (!configurado()) return null;
  const supabase = await clienteUsuario();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: perfil, error } = await supabase
    .from("perfis").select("id, papel, nome, ativo").eq("id", data.user.id).maybeSingle<Perfil>();
  if (error) throw new Error(`Falha ao ler o perfil: ${error.message}`);
  return perfil;
});

export async function exigirAdmin() {
  const perfil = await obterPerfil();
  if (!perfil) redirect("/entrar");
  if (perfil.papel !== "admin") redirect("/central");
  if (!perfil.ativo) redirect("/acesso-bloqueado");
  return { perfil, supabase: await clienteUsuario() };
}

export type MeuResumo = {
  id: string; nome: string; total: number; vendidos: number; disponiveis: number;
  percentual: number; primeiro: number; ultimo: number;
};

export async function exigirParticipante() {
  const perfil = await obterPerfil();
  if (!perfil) redirect("/entrar");
  if (perfil.papel === "admin") redirect("/admin");
  const supabase = await clienteUsuario();
  const { data, error } = await supabase
    .from("vw_participantes")
    .select("id, nome, total, vendidos, disponiveis, percentual, primeiro, ultimo")
    .maybeSingle<MeuResumo>();
  if (error) throw new Error(`Falha ao ler o participante: ${error.message}`);
  // Bloqueado: o RLS não devolve nem o próprio cadastro.
  if (!data) redirect("/acesso-bloqueado");
  return { perfil, supabase, eu: data };
}
