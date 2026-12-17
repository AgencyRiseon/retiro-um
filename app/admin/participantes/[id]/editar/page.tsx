import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FormEdicao, type DadosFicha } from "@/componentes/form-participante";
import { uuid } from "@/lib/busca";
import { exigirAdmin } from "@/lib/sessao";

export const metadata: Metadata = { title: "Editar participante" };
export default async function Pagina({ params }: { params: Promise<{ id: string }> }) {
  const { supabase } = await exigirAdmin();
  const id = uuid((await params).id);
  if (!id) notFound();
  const { data, error } = await supabase.from("participantes").select("nome, telefone, endereco, nome_pai, nome_mae, data_nascimento").eq("id", id).maybeSingle<DadosFicha>();
  if (error) throw new Error(error.message);
  if (!data) notFound();
  return <><h1 className="mb-5">Editar participante</h1><FormEdicao id={id} dados={data} /></>;
}
