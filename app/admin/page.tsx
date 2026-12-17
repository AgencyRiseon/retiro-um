import Link from "next/link";
import { Vazio } from "@/componentes/basicos";
import { ColunasParticipantes, Distribuicao, Evolucao, Ranking } from "@/componentes/graficos";
import { AtualizacaoAutomatica } from "@/componentes/navegacao";
import { inteiro, porcento } from "@/lib/formato";
import { buscarTodas } from "@/lib/paginas";
import { exigirAdmin } from "@/lib/sessao";
import type { LinhaParticipante } from "@/lib/tipos";

type Indicadores = Record<"participantes" | "ativadas" | "pendentes" | "bloqueadas" | "distribuidos" | "vendidos" | "disponiveis" | "concluidos" | "com_disponiveis" | "sem_vendas", number>;
type Resumo = Pick<LinhaParticipante, "id" | "nome" | "vendidos" | "total">;

/** Últimos 30 dias, com zero nos dias sem venda. */
function ultimosDias(linhas: { dia: string; vendas: number }[]) {
  const porDia = new Map(linhas.map((l) => [l.dia, l.vendas]));
  const hoje = new Date(`${new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" })}T12:00:00Z`).getTime();
  return Array.from({ length: 30 }, (_, i) => {
    const dia = new Date(hoje - (29 - i) * 86_400_000).toISOString().slice(0, 10);
    return { dia, vendas: porDia.get(dia) ?? 0 };
  });
}

export default async function Dashboard() {
  const { supabase } = await exigirAdmin();
  const [ind, participantes, dias] = await Promise.all([
    supabase.rpc("admin_indicadores"),
    buscarTodas<Resumo>((a, b) => supabase.from("vw_participantes").select("id, nome, vendidos, total").order("ordem").range(a, b)),
    supabase.from("vw_vendas_por_dia").select("dia, vendas").order("dia", { ascending: false }).limit(31),
  ]);
  if (ind.error || dias.error) throw new Error((ind.error ?? dias.error)!.message);
  const i = ind.data as Indicadores;
  const pct = i.distribuidos ? (100 * i.vendidos) / i.distribuidos : 0;

  if (i.participantes === 0) {
    return <>
      <h1 className="mb-6">Dashboard</h1>
      <div className="painel"><Vazio titulo="Nenhum participante cadastrado">
        <p className="mb-4">Os indicadores aparecem assim que o primeiro participante receber seus 70 números.</p>
        <Link href="/admin/participantes/novo" className="botao botao-principal">Cadastrar participante</Link>
      </Vazio></div>
    </>;
  }
  const grupos = [
    { titulo: "Participantes", href: "/admin/participantes", itens: [["Cadastrados", i.participantes], ["Contas ativadas", i.ativadas], ["Contas pendentes", i.pendentes], ["Bloqueados", i.bloqueadas]] },
    { titulo: "Progresso das cartelas", href: "/admin/relatorios", itens: [["Venderam os 70 números", i.concluidos], ["Ainda têm números", i.com_disponiveis], ["Sem nenhuma venda", i.sem_vendas]] },
  ] as const;

  return (
    <>
      <AtualizacaoAutomatica />
      <h1 className="mb-6">Dashboard</h1>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="painel p-5 lg:col-span-2">
          <h2>Números da campanha</h2>
          <div className="mt-3 flex flex-wrap items-end gap-x-12 gap-y-4">
            <p><span className="block text-5xl font-bold">{porcento(pct)}</span><span className="text-sm text-terra">dos números vendidos</span></p>
            <dl className="flex flex-wrap gap-x-10 gap-y-3">
              {([["Distribuídos", i.distribuidos], ["Vendidos", i.vendidos], ["Disponíveis", i.disponiveis]] as const).map(([r, v]) => (
                <div key={r}><dt className="text-sm text-terra">{r}</dt><dd className="text-2xl font-bold">{inteiro(v)}</dd></div>
              ))}
            </dl>
          </div>
          <Distribuicao vendidos={i.vendidos} disponiveis={i.disponiveis} />
        </section>
        {grupos.map((g) => (
          <section key={g.titulo} className="painel p-5">
            <h2><Link href={g.href} className="hover:underline">{g.titulo}</Link></h2>
            <dl className="mt-3 divide-y divide-kraft/60">
              {g.itens.map(([r, v]) => <div key={r} className="flex items-baseline justify-between gap-4 py-2"><dt>{r}</dt><dd className="text-xl font-bold tabular-nums">{inteiro(v)}</dd></div>)}
            </dl>
          </section>
        ))}
        <section className="painel min-w-0 p-5 lg:col-span-2"><h2>Evolução das vendas nos últimos 30 dias</h2><Evolucao dias={ultimosDias(dias.data ?? [])} /></section>
        <section className="painel min-w-0 p-5"><h2>Vendas por participante</h2><ColunasParticipantes linhas={participantes} /></section>
        <section className="painel min-w-0 p-5"><h2>Ranking de participantes</h2><Ranking linhas={participantes} /></section>
      </div>
    </>
  );
}
