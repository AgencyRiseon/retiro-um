import type { Metadata } from "next";
import { Download } from "lucide-react";
import Link from "next/link";
import { Vazio } from "@/componentes/basicos";
import { Escolha, Periodo } from "@/componentes/filtros";
import { opcao, type Parametros } from "@/lib/busca";
import { opcoesParticipantes } from "@/lib/consultas";
import { inteiro, SITUACOES } from "@/lib/formato";
import { lerFiltro, montarRelatorio, RELATORIOS, TIPOS } from "@/lib/relatorios";
import { exigirAdmin } from "@/lib/sessao";

export const metadata: Metadata = { title: "Relatórios" };
const NA_TELA = 100;

export default async function Pagina({ searchParams }: { searchParams: Promise<Parametros> }) {
  const { supabase } = await exigirAdmin();
  const p = await searchParams;
  const tipo = opcao(p, "tipo", TIPOS) || "vendas-por-participante", f = lerFiltro(p), def = RELATORIOS[tipo];
  const [r, opcoes] = await Promise.all([montarRelatorio(supabase, tipo, f), opcoesParticipantes(supabase)]);
  const filtros = new URLSearchParams(Object.entries(f).filter(([k, v]) => v && (def.periodo || (k !== "de" && k !== "ate"))));
  return (
    <>
      <h1 className="mb-5">Relatórios</h1>
      <div className="grid items-start gap-4 lg:grid-cols-[16rem_1fr]">
        <nav aria-label="Tipos de relatório" className="painel grid p-2">
          {TIPOS.map((t) => (
            <Link key={t} href={`/admin/relatorios?tipo=${t}`} aria-current={t === tipo ? "page" : undefined}
              className={`flex min-h-11 items-center rounded-md px-3 py-2 text-sm font-semibold ${t === tipo ? "bg-sol" : "hover:bg-bege"}`}>{RELATORIOS[t].titulo}</Link>
          ))}
        </nav>
        <section className="painel min-w-0">
          <div className="border-b border-kraft p-4">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl">{def.titulo}</h2>
              {r.linhas.length > 0 && <a className="botao botao-whatsapp" href={`/admin/relatorios/${tipo}/exportar${filtros.size ? `?${filtros}` : ""}`} download><Download size={18} aria-hidden />Exportar para Excel</a>}
            </div>
            <form key={tipo} action="/admin/relatorios" className="flex flex-wrap items-end gap-3">
              <input type="hidden" name="tipo" value={tipo} />
              <Escolha nome="participante" rotulo="Participante" valor={f.participante} opcoes={opcoes} />
              <Escolha nome="situacao" rotulo="Situação da conta" todos="Todas" valor={f.situacao} opcoes={Object.entries(SITUACOES)} />
              {def.periodo && <Periodo de={f.de} ate={f.ate} />}
              <button className="botao botao-principal">Filtrar</button>
              {filtros.size > 0 && <Link className="link self-center text-sm" href={`/admin/relatorios?tipo=${tipo}`}>Limpar filtros</Link>}
            </form>
          </div>
          {r.linhas.length === 0 ? <Vazio titulo="Nada para mostrar neste relatório">{filtros.size > 0 ? "Mude os filtros para ver outros registros." : "Os dados aparecem conforme a campanha avança."}</Vazio> : <>
            <div className="overflow-x-auto">
              <table className="tabela">
                <thead><tr>{r.colunas.map((c) => <th key={c.titulo} className={c.numero ? "!text-right" : ""}>{c.titulo}</th>)}</tr></thead>
                <tbody>
                  {r.linhas.slice(0, NA_TELA).map((l, i) => (
                    <tr key={i}>{l.map((v, j) => <td key={j} data-rotulo={r.colunas[j].titulo} className={`${r.colunas[j].numero ? "text-right tabular-nums" : ""} ${r.colunas[j].largura <= 20 ? "whitespace-nowrap" : ""} ${j === 0 && typeof v === "string" ? "titulo font-semibold" : ""}`}>{typeof v === "number" ? v.toLocaleString("pt-BR") : v}</td>)}</tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="border-t border-kraft px-4 py-3 text-sm text-terra">
              {r.linhas.length > NA_TELA ? `Mostrando ${NA_TELA} de ${inteiro(r.linhas.length)} linhas. A planilha traz todas.` : `${inteiro(r.linhas.length)} ${r.linhas.length === 1 ? "linha" : "linhas"}`}
            </p>
          </>}
        </section>
      </div>
    </>
  );
}
