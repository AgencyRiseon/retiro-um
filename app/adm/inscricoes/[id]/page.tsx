import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FormCadastro, type DadosFicha } from "@/componentes/form-participante";
import { uuid } from "@/lib/busca";
import { exigirAdmin } from "@/lib/sessao";

export const metadata: Metadata = { title: "Aprovar inscrição" };
export default async function Pagina({ params }: { params: Promise<{ id: string }> }) {
  const { supabase } = await exigirAdmin();
  const id = uuid((await params).id);
  if (!id) notFound();
  // Sem filtrar a situação: depois de aprovar, a página é recarregada e precisa continuar mostrando o convite.
  const { data, error } = await supabase.from("inscricoes").select("nome, telefone, endereco, nome_pai, nome_mae")
    .eq("id", id).maybeSingle<Omit<DadosFicha, "data_nascimento">>();
  if (error) throw new Error(error.message);
  if (!data) notFound();
  return (
    <>
      <p className="mb-2 text-sm"><Link className="link" href="/adm/inscricoes">Inscrições</Link></p>
      <h1 className="mb-5">Aprovar inscrição</h1>
      <FormCadastro inscricao={{ id, dados: data }} />
    </>
  );
}
