import { NextResponse, type NextRequest } from "next/server";
import { gerarPlanilha } from "@/lib/planilha";
import { lerFiltro, montarRelatorio, RELATORIOS, TIPOS, type Tipo } from "@/lib/relatorios";
import { exigirAdmin } from "@/lib/sessao";

export async function GET(request: NextRequest, { params }: { params: Promise<{ tipo: string }> }) {
  const { supabase } = await exigirAdmin();
  const { tipo } = await params;
  if (!TIPOS.includes(tipo as Tipo)) return new NextResponse("Relatório não encontrado", { status: 404 });
  const t = tipo as Tipo;
  const relatorio = await montarRelatorio(supabase, t, lerFiltro(Object.fromEntries(request.nextUrl.searchParams)));
  // Exportar dados pessoais fica registrado. Sem registro, não exporta.
  const { error } = await supabase.rpc("admin_registrar_exportacao", { p_relatorio: RELATORIOS[t].titulo, p_linhas: relatorio.linhas.length });
  if (error) throw new Error(error.message);
  const hoje = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
  return new NextResponse(new Uint8Array(await gerarPlanilha(RELATORIOS[t].titulo, relatorio)), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="retiro-um-${t}-${hoje}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
