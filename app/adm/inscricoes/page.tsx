import type { Metadata } from "next";
import { Check } from "lucide-react";
import Link from "next/link";
import { Paginacao, POR_PAGINA, Vazio } from "@/componentes/basicos";
import { RecusarInscricao } from "@/componentes/recusar-inscricao";
import { pagina, type Parametros } from "@/lib/busca";
import { dataHora, telefone } from "@/lib/formato";
import { exigirAdmin } from "@/lib/sessao";
import type { LinhaInscricao } from "@/lib/tipos";

export const metadata: Metadata = { title: "Inscrições" };

export default async function Pagina({ searchParams }: { searchParams: Promise<Parametros> }) {
  const { supabase } = await exigirAdmin();
  const p = await searchParams, pag = pagina(p);
  const { data: linhas, count, error } = await supabase.from("inscricoes")
    .select("id, nome, telefone, endereco, nome_pai, nome_mae, criada_em", { count: "exact" })
    .eq("situacao", "pendente").order("criada_em").order("id")
    .range((pag - 1) * POR_PAGINA, pag * POR_PAGINA - 1).returns<LinhaInscricao[]>();
  if (error && error.code !== "PGRST103") throw new Error(error.message);
  return (
    <>
      <h1>Inscrições</h1>
      <p className="mb-5 mt-1 text-terra">Pedidos feitos pelo site. Ao aprovar, a pessoa recebe 70 números e um convite.</p>
      <div className="painel">
        {!linhas?.length
          ? <Vazio titulo="Nenhuma inscrição esperando">Quando alguém se inscrever pelo site, o pedido aparece aqui.</Vazio>
          : <>
            <div className="overflow-x-auto">
              <table className="tabela tabela-larga">
                <thead><tr><th>Nome</th><th>Telefone</th><th>Endereço</th><th>Pai</th><th>Mãe</th><th>Enviada em</th><th><span className="sr-only">Ações</span></th></tr></thead>
                <tbody>
                  {linhas.map((l) => (
                    <tr key={l.id}>
                      <td className="titulo font-semibold">{l.nome}</td>
                      <td data-rotulo="Telefone" className="whitespace-nowrap">{telefone(l.telefone)}</td>
                      <td data-rotulo="Endereço">{l.endereco}</td>
                      <td data-rotulo="Pai">{l.nome_pai}</td>
                      <td data-rotulo="Mãe">{l.nome_mae}</td>
                      <td data-rotulo="Enviada em" className="tabular-nums">{dataHora(l.criada_em)}</td>
                      <td className="acoes"><div className="flex gap-1">
                        <Link href={`/adm/inscricoes/${l.id}`} className="botao botao-mini botao-principal"><Check size={16} aria-hidden />Aprovar</Link>
                        <RecusarInscricao id={l.id} nome={l.nome} />
                      </div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Paginacao base="/adm/inscricoes" params={p} pagina={pag} total={count ?? 0} />
          </>}
      </div>
    </>
  );
}
