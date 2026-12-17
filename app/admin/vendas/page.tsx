import type { Metadata } from "next";
import Link from "next/link";
import { Paginacao, POR_PAGINA, Vazio } from "@/componentes/basicos";
import { BotaoCancelarVenda } from "@/componentes/cancelar-venda";
import { Escolha, Filtros, Periodo, Texto } from "@/componentes/filtros";
import { dia, opcao, pagina, termoBusca, um, uuid, type Parametros } from "@/lib/busca";
import { opcoesParticipantes } from "@/lib/consultas";
import { dataHora, numero4, telefone } from "@/lib/formato";
import { fimDoDia, inicioDoDia } from "@/lib/relatorios";
import { exigirAdmin } from "@/lib/sessao";
import type { LinhaVenda } from "@/lib/tipos";

export const metadata: Metadata = { title: "Vendas" };

export default async function Pagina({ searchParams }: { searchParams: Promise<Parametros> }) {
  const { supabase } = await exigirAdmin();
  const p = await searchParams;
  const q = um(p, "q"), participante = uuid(um(p, "participante")), situacao = opcao(p, "situacao", ["ativa", "cancelada"] as const);
  const de = dia(p, "de"), ate = dia(p, "ate"), pag = pagina(p);
  let c = supabase.from("vw_vendas").select("*", { count: "exact" }).order("vendida_em", { ascending: false }).order("id").range((pag - 1) * POR_PAGINA, pag * POR_PAGINA - 1);
  const termo = termoBusca(q);
  if (termo) c = /^\d{1,6}$/.test(q.trim()) ? c.eq("numero", Number(q)) : c.ilike("busca", termo);
  if (participante) c = c.eq("participante_id", participante);
  if (situacao) c = c.eq("situacao", situacao);
  if (de) c = c.gte("vendida_em", inicioDoDia(de));
  if (ate) c = c.lte("vendida_em", fimDoDia(ate));
  const [{ data: linhas, count, error }, opcoes] = await Promise.all([c.returns<LinhaVenda[]>(), opcoesParticipantes(supabase)]);
  if (error && error.code !== "PGRST103") throw new Error(error.message);
  const filtrado = Boolean(q || participante || situacao || de || ate);
  return (
    <>
      <h1 className="mb-5">Vendas</h1>
      <Filtros base="/admin/vendas" ativo={filtrado}>
        <Texto nome="q" rotulo="Número, nome, telefone ou e-mail" valor={q} />
        <Escolha nome="participante" rotulo="Participante" valor={participante} opcoes={opcoes} />
        <Escolha nome="situacao" rotulo="Situação" todos="Todas" valor={situacao} opcoes={[["ativa", "Ativas"], ["cancelada", "Canceladas"]]} />
        <Periodo de={de} ate={ate} />
      </Filtros>
      <div className="painel">
        {!linhas?.length ? (filtrado
          ? <Vazio titulo="Nenhuma venda com esses filtros"><Link className="link" href="/admin/vendas">Limpar filtros</Link></Vazio>
          : <Vazio titulo="Nenhuma venda registrada">As vendas aparecem aqui quando os participantes registram compradores.</Vazio>
        ) : <>
          <div className="overflow-x-auto">
            <table className="tabela">
              <thead><tr><th>Número</th><th>Participante</th><th>Comprador</th><th>Telefone</th><th>E-mail</th><th>Data da venda</th><th>Situação</th></tr></thead>
              <tbody>
                {linhas.map((v) => (
                  <tr key={v.id}>
                    <td className="titulo"><span className="font-titulo">{numero4(v.numero)}</span></td>
                    <td data-rotulo="Participante"><Link className="hover:underline" href={`/admin/participantes/${v.participante_id}`}>{v.participante}</Link></td>
                    <td data-rotulo="Comprador">{v.comprador}</td>
                    <td data-rotulo="Telefone" className="whitespace-nowrap">{telefone(v.telefone)}</td>
                    <td data-rotulo="E-mail">{v.email}</td>
                    <td data-rotulo="Data da venda" className="whitespace-nowrap tabular-nums">{dataHora(v.vendida_em)}</td>
                    <td className="acoes">
                      {v.situacao === "ativa" ? <BotaoCancelarVenda id={v.id} numero={v.numero} comprador={v.comprador} /> : (
                        <div className="text-left text-sm max-w-64"><span className="etiqueta etiqueta-alerta">Cancelada</span>
                          <p className="mt-1">{v.motivo_cancelamento}</p>
                          <p className="text-terra">{v.cancelada_por_nome}, {dataHora(v.cancelada_em!)}</p></div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Paginacao base="/admin/vendas" params={p} pagina={pag} total={count ?? 0} />
        </>}
      </div>
    </>
  );
}
