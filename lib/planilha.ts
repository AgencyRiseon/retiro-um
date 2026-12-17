import "server-only";
import writeExcelFile from "write-excel-file/node";
import type { Relatorio } from "./relatorios";

/** Textos são gravados como texto, nunca como fórmula: nomes digitados não executam nada no Excel. */
export async function gerarPlanilha(titulo: string, r: Relatorio): Promise<Buffer> {
  const cabecalho = r.colunas.map((c) => ({
    value: c.titulo, type: String, fontWeight: "bold" as const, backgroundColor: "#C8471A", textColor: "#FFFFFF",
    align: c.numero ? ("right" as const) : ("left" as const),
  }));
  const linhas = r.linhas.map((l) => l.map((v) =>
    typeof v === "number" ? { value: v, type: Number } : { value: v, type: String, wrap: v.length > 60, alignVertical: "top" as const }));
  return writeExcelFile([cabecalho, ...linhas], {
    sheet: titulo.slice(0, 31), columns: r.colunas.map((c) => ({ width: c.largura })), stickyRowsCount: 1,
  }).toBuffer();
}
