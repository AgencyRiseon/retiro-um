"use server";

import { revalidatePath } from "next/cache";
import { exigirParticipante } from "@/lib/sessao";
import { numero4 } from "@/lib/formato";
import { falhaDeValidacao, falhaDoBanco, type Resultado } from "@/lib/resultado";
import { esquemaComprador } from "@/lib/validacao";

export async function registrarVenda(numero: number, _: Resultado | null, form: FormData): Promise<Resultado> {
  const { supabase } = await exigirParticipante();
  if (!Number.isInteger(numero)) return { ok: false, mensagem: "Escolha um número da sua cartela." };
  const v = esquemaComprador.safeParse(Object.fromEntries(form));
  if (!v.success) return falhaDeValidacao(v.error);
  const { error } = await supabase.rpc("registrar_venda", {
    p_numero: numero, p_nome: v.data.nome, p_telefone: v.data.telefone, p_email: v.data.email,
  });
  revalidatePath("/central", "layout");
  if (error) return falhaDoBanco(error);
  return { ok: true, mensagem: `Número ${numero4(numero)} vendido para ${v.data.nome}.` };
}
