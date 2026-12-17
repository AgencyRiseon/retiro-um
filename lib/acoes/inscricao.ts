"use server";

import { falhaDeValidacao, falhaDoBanco, type Resultado } from "@/lib/resultado";
import { clienteSecreto } from "@/lib/supabase/secreto";
import { esquemaInscricao } from "@/lib/validacao";

export async function enviarInscricao(_: Resultado | null, form: FormData): Promise<Resultado> {
  const recebida: Resultado = { ok: true, mensagem: "Inscrição enviada." };
  // Campo invisível para pessoas: só robôs preenchem.
  if (form.get("site")) return recebida;
  const v = esquemaInscricao.safeParse(Object.fromEntries(form));
  if (!v.success) return falhaDeValidacao(v.error);
  const { error } = await clienteSecreto().rpc("servidor_registrar_inscricao",
    Object.fromEntries(Object.entries(v.data).map(([k, x]) => [`p_${k}`, x])));
  return error ? falhaDoBanco(error) : recebida;
}
