import type { Metadata } from "next";
import { Paginacao, POR_PAGINA } from "@/componentes/basicos";
import { FormConfig, ModoCampanha, type Config } from "@/componentes/form-config";
import { pagina, type Parametros } from "@/lib/busca";
import { dataHora, numero4 } from "@/lib/formato";
import { exigirAdmin } from "@/lib/sessao";

export const metadata: Metadata = { title: "Configurações" };
type Registro = { id: number; ocorrido_em: string; acao: string; detalhes: Record<string, string | number>; usuario: string | null };

const ACOES: Record<string, string> = {
  participante_cadastrado: "Cadastrou participante", participante_editado: "Editou participante", participante_bloqueado: "Bloqueou participante",
  participante_reativado: "Reativou participante", convite_gerado: "Gerou convite", convite_revogado: "Revogou convite", conta_ativada: "Ativou a conta",
  inscricao_recusada: "Recusou inscrição", venda_cancelada: "Cancelou venda", configuracoes_salvas: "Salvou configurações", campanha_liberada: "Liberou a campanha", campanha_pausada: "Pausou registros",
  campanha_retomada: "Retomou registros", relatorio_exportado: "Exportou relatório", admin_criado: "Conta de administrador criada",
};
function descrever(r: Registro) {
  const d = r.detalhes;
  return [d.nome, d.numeros && `números ${d.numeros}`, d.campos && `alterou ${d.campos}`, d.numero && `número ${numero4(Number(d.numero))}`,
    d.motivo && `motivo: ${d.motivo}`, d.modalidade, d.autorizacao, d.linhas !== undefined && `${d.linhas} linhas`].filter(Boolean).join(", ");
}

export default async function Pagina({ searchParams }: { searchParams: Promise<Parametros> }) {
  const { supabase } = await exigirAdmin();
  const p = await searchParams, pag = pagina(p);
  const [config, testes, auditoria] = await Promise.all([
    supabase.from("configuracoes").select("*").single<Config>(),
    supabase.from("vendas").select("id", { count: "exact", head: true }).eq("teste", true).is("cancelada_em", null),
    supabase.from("vw_auditoria").select("id, ocorrido_em, acao, detalhes, usuario", { count: "exact" }).order("id", { ascending: false })
      .range((pag - 1) * POR_PAGINA, pag * POR_PAGINA - 1).returns<Registro[]>(),
  ]);
  if (config.error || testes.error) throw new Error((config.error ?? testes.error)!.message);
  const c = config.data;
  return (
    <>
      <h1 className="mb-5">Configurações</h1>
      <div className="grid items-start gap-4 lg:grid-cols-[1.5fr_1fr]">
        <section className="painel p-5"><h2 className="mb-4 text-xl">Página pública e convites</h2><FormConfig c={c} /></section>
        <section className="painel p-5">
          <h2 className="mb-2 text-xl">Situação da campanha</h2>
          <p className="mb-4">{c.modo === "teste"
            ? "Em testes. Os registros servem para experimentar o sistema. Libere somente depois de verificar a modalidade e as autorizações legais aplicáveis."
            : c.modo === "pausada" ? "Pausada. Ninguém registra vendas até você retomar." : "Liberada. Os participantes registram vendas normalmente."}</p>
          {c.modo !== "teste" && <dl className="mb-4 grid gap-2 text-sm">
            <div><dt className="text-terra">Modalidade</dt><dd>{c.modalidade}</dd></div>
            <div><dt className="text-terra">Autorização</dt><dd>{c.autorizacao}</dd></div>
            <div><dt className="text-terra">Liberada em</dt><dd>{dataHora(c.liberada_em!)}</dd></div>
          </dl>}
          <ModoCampanha modo={c.modo} testes={testes.count ?? 0} />
        </section>
      </div>
      <section className="painel mt-4">
        <h2 className="p-5 pb-2 text-xl">Histórico de ações</h2>
        {auditoria.data?.length ? <>
          <table className="tabela">
            <thead><tr><th>Data</th><th>Quem</th><th>Ação</th><th>Detalhes</th></tr></thead>
            <tbody>{auditoria.data.map((r) => (
              <tr key={r.id}>
                <td data-rotulo="Data" className="whitespace-nowrap tabular-nums">{dataHora(r.ocorrido_em)}</td><td data-rotulo="Quem">{r.usuario}</td>
                <td data-rotulo="Ação">{ACOES[r.acao] ?? r.acao}</td><td data-rotulo="Detalhes">{descrever(r)}</td>
              </tr>))}</tbody>
          </table>
          <Paginacao base="/adm/configuracoes" params={p} pagina={pag} total={auditoria.count ?? 0} />
        </> : <p className="px-5 pb-5 text-terra">Nenhuma ação registrada.</p>}
      </section>
    </>
  );
}
