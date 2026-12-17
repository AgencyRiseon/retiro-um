import type { Metadata } from "next";
import { UserPlus } from "lucide-react";
import Link from "next/link";
import { CelulaProgresso, EtiquetaSituacao, Paginacao, POR_PAGINA, Vazio } from "@/componentes/basicos";
import { AcoesParticipante } from "@/componentes/acoes-participante";
import { Escolha, Filtros, Texto } from "@/componentes/filtros";
import { opcao, pagina, termoBusca, um, type Parametros } from "@/lib/busca";
import { data, PROGRESSOS, SITUACOES, telefone, type Progresso, type Situacao } from "@/lib/formato";
import { exigirAdmin } from "@/lib/sessao";
import type { LinhaParticipante } from "@/lib/tipos";

export const metadata: Metadata = { title: "Participantes" };
const situacoes = Object.keys(SITUACOES) as Situacao[], progressos = Object.keys(PROGRESSOS) as Progresso[];

export default async function Pagina({ searchParams }: { searchParams: Promise<Parametros> }) {
  const { supabase } = await exigirAdmin();
  const p = await searchParams;
  const q = um(p, "q"), situacao = opcao(p, "situacao", situacoes), progresso = opcao(p, "progresso", progressos), pag = pagina(p);
  let c = supabase.from("vw_participantes").select("*", { count: "exact" }).order("ordem").range((pag - 1) * POR_PAGINA, pag * POR_PAGINA - 1);
  const termo = termoBusca(q);
  if (termo) c = c.ilike("busca", termo);
  if (situacao) c = c.eq("situacao", situacao);
  if (progresso) c = c.eq("progresso", progresso);
  const { data: linhas, count, error } = await c.returns<LinhaParticipante[]>();
  if (error && error.code !== "PGRST103") throw new Error(error.message);
  const filtrado = Boolean(q || situacao || progresso);
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1>Participantes</h1>
        <Link href="/admin/participantes/novo" className="botao botao-principal"><UserPlus size={18} aria-hidden />Cadastrar participante</Link>
      </div>
      <Filtros base="/admin/participantes" ativo={filtrado}>
        <Texto nome="q" rotulo="Nome ou telefone" valor={q} />
        <Escolha nome="situacao" rotulo="Situação da conta" todos="Todas" valor={situacao} opcoes={Object.entries(SITUACOES)} />
        <Escolha nome="progresso" rotulo="Progresso de vendas" valor={progresso} opcoes={Object.entries(PROGRESSOS)} />
      </Filtros>
      <div className="painel">
        {!linhas?.length ? (filtrado
          ? <Vazio titulo="Nenhum participante com esses filtros"><Link className="link" href="/admin/participantes">Limpar filtros</Link></Vazio>
          : <Vazio titulo="Nenhum participante cadastrado">Cada cadastro gera 70 números e um convite para a pessoa ativar a conta.</Vazio>
        ) : <>
          <div className="overflow-x-auto">
            <table className="tabela tabela-larga">
              <thead><tr><th>Nome</th><th>Telefone</th><th>E-mail</th><th>Nascimento</th><th>Conta</th><th>Vendidos</th><th>Disponíveis</th><th>Conclusão</th><th><span className="sr-only">Ações</span></th></tr></thead>
              <tbody>
                {linhas.map((l) => (
                  <tr key={l.id}>
                    <td className="titulo font-semibold"><Link className="hover:underline" href={`/admin/participantes/${l.id}`}>{l.nome}</Link></td>
                    <td data-rotulo="Telefone" className="whitespace-nowrap">{telefone(l.telefone)}</td>
                    <td data-rotulo="E-mail" className="min-w-32 [overflow-wrap:anywhere]">{l.email ?? <span className="text-terra">Após ativação</span>}</td>
                    <td data-rotulo="Nascimento" className="tabular-nums">{data(l.data_nascimento)}</td>
                    <td data-rotulo="Conta"><EtiquetaSituacao situacao={l.situacao} /></td>
                    <td data-rotulo="Vendidos" className="tabular-nums">{l.vendidos}</td>
                    <td data-rotulo="Disponíveis" className="tabular-nums">{l.disponiveis}</td>
                    <td data-rotulo="Conclusão"><CelulaProgresso percentual={l.percentual} nome={l.nome} /></td>
                    <td className="acoes"><AcoesParticipante id={l.id} nome={l.nome} situacao={l.situacao} ativada={Boolean(l.ativado_em)} compacto /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Paginacao base="/admin/participantes" params={p} pagina={pag} total={count ?? 0} />
        </>}
      </div>
    </>
  );
}
