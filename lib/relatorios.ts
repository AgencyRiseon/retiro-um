import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { dia, opcao, um, uuid, type Parametros } from "./busca";
import { data, dataHora, numero4, SITUACOES, telefone, type Situacao } from "./formato";
import { buscarTodas } from "./paginas";
import type { LinhaParticipante, LinhaVenda } from "./tipos";

// Brasília não tem horário de verão desde 2019.
export const inicioDoDia = (d: string) => `${d}T00:00:00-03:00`;
export const fimDoDia = (d: string) => `${d}T23:59:59.999-03:00`;

export const RELATORIOS = {
  "vendas-por-participante": { titulo: "Vendas por participante", periodo: true },
  "numeros-disponiveis": { titulo: "Números disponíveis por participante", periodo: false },
  ranking: { titulo: "Ranking de vendas", periodo: true },
  compradores: { titulo: "Lista geral de compradores", periodo: true },
  concluidos: { titulo: "Participantes que concluíram os 70 números", periodo: false },
  "sem-vendas": { titulo: "Participantes sem nenhuma venda", periodo: false },
} as const;
export type Tipo = keyof typeof RELATORIOS;
export const TIPOS = Object.keys(RELATORIOS) as Tipo[];

export type Filtro = { participante: string; situacao: Situacao | ""; de: string; ate: string };
export const lerFiltro = (p: Parametros): Filtro => ({
  participante: uuid(um(p, "participante")),
  situacao: opcao(p, "situacao", Object.keys(SITUACOES) as Situacao[]),
  de: dia(p, "de"), ate: dia(p, "ate"),
});

/** largura em caracteres, usada na planilha */
export type Coluna = { titulo: string; largura: number; numero?: boolean };
export type Relatorio = { colunas: Coluna[]; linhas: (string | number)[][] };

export async function montarRelatorio(supabase: SupabaseClient, tipo: Tipo, f: Filtro): Promise<Relatorio> {
  const participantes = await buscarTodas<LinhaParticipante>((a, b) => {
    let c = supabase.from("vw_participantes").select("*").order("nome").order("id").range(a, b);
    if (f.participante) c = c.eq("id", f.participante);
    if (f.situacao) c = c.eq("situacao", f.situacao);
    if (tipo === "concluidos") c = c.eq("progresso", "concluido");
    if (tipo === "sem-vendas") c = c.eq("progresso", "sem_vendas");
    return c.returns<LinhaParticipante[]>();
  });
  const nome = { titulo: "Participante", largura: 32 }, fone = { titulo: "Telefone", largura: 18 }, email = { titulo: "E-mail", largura: 32 };
  const num = (titulo: string, largura = 14): Coluna => ({ titulo, largura, numero: true });

  if (RELATORIOS[tipo].periodo) {
    const incluidos = new Map(participantes.map((p) => [p.id, p]));
    const vendas = (await buscarTodas<LinhaVenda>((a, b) => {
      let c = supabase.from("vw_vendas").select("*").eq("situacao", "ativa").order("numero").range(a, b);
      if (f.participante) c = c.eq("participante_id", f.participante);
      if (f.de) c = c.gte("vendida_em", inicioDoDia(f.de));
      if (f.ate) c = c.lte("vendida_em", fimDoDia(f.ate));
      return c.returns<LinhaVenda[]>();
    })).filter((v) => incluidos.has(v.participante_id));

    if (tipo === "compradores") {
      vendas.sort((a, b) => a.comprador.localeCompare(b.comprador, "pt-BR") || a.numero - b.numero);
      return {
        colunas: [{ titulo: "Comprador", largura: 32 }, fone, email, { titulo: "Número", largura: 10 }, nome, { titulo: "Data da venda", largura: 18 }],
        linhas: vendas.map((v) => [v.comprador, telefone(v.telefone), v.email, numero4(v.numero), v.participante, dataHora(v.vendida_em)]),
      };
    }
    const total = new Map<string, number>(), ultima = new Map<string, string>();
    for (const v of vendas) {
      total.set(v.participante_id, (total.get(v.participante_id) ?? 0) + 1);
      if (v.vendida_em > (ultima.get(v.participante_id) ?? "")) ultima.set(v.participante_id, v.vendida_em);
    }
    const qtd = (p: LinhaParticipante) => total.get(p.id) ?? 0;
    const noPeriodo = f.de || f.ate ? "Vendas no período" : "Vendas";
    if (tipo === "ranking") {
      const ordem = participantes.filter((p) => qtd(p) > 0).sort((a, b) => qtd(b) - qtd(a) || a.nome.localeCompare(b.nome, "pt-BR"));
      return {
        colunas: [num("Posição", 10), nome, fone, num(noPeriodo, 18), num("% dos 70 números", 18)],
        linhas: ordem.map((p) => [1 + ordem.filter((o) => qtd(o) > qtd(p)).length, p.nome, telefone(p.telefone), qtd(p), Math.round((1000 * qtd(p)) / p.total) / 10]),
      };
    }
    return {
      colunas: [nome, fone, { titulo: "Conta", largura: 12 }, num(noPeriodo, 18), num("Disponíveis hoje", 16), num("Conclusão total (%)", 18), { titulo: "Última venda", largura: 18 }],
      linhas: participantes.map((p) => [p.nome, telefone(p.telefone), SITUACOES[p.situacao], qtd(p), p.disponiveis, p.percentual, ultima.has(p.id) ? dataHora(ultima.get(p.id)!) : ""]),
    };
  }

  if (tipo === "numeros-disponiveis") {
    const livres = await buscarTodas<{ numero: number; participante_id: string }>((a, b) => {
      let c = supabase.from("numeros").select("numero, participante_id").eq("status", "disponivel").order("numero").range(a, b);
      if (f.participante) c = c.eq("participante_id", f.participante);
      return c;
    });
    const porPessoa = Map.groupBy(livres, (n) => n.participante_id);
    return {
      colunas: [nome, fone, num("Disponíveis"), { titulo: "Números", largura: 90 }],
      linhas: participantes.filter((p) => porPessoa.has(p.id))
        .map((p) => [p.nome, telefone(p.telefone), porPessoa.get(p.id)!.length, porPessoa.get(p.id)!.map((n) => numero4(n.numero)).join(", ")]),
    };
  }
  return {
    colunas: [nome, fone, email, { titulo: "Conta", largura: 12 }, { titulo: "Nascimento", largura: 14 }, { titulo: "Faixa de números", largura: 18 }, num("Vendidos")],
    linhas: participantes.map((p) => [p.nome, telefone(p.telefone), p.email ?? "", SITUACOES[p.situacao], data(p.data_nascimento), `${numero4(p.primeiro)} a ${numero4(p.ultimo)}`, p.vendidos]),
  };
}
