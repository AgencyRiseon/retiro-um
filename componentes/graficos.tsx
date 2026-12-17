import Link from "next/link";
import { data, inteiro, plural, porcento } from "@/lib/formato";

type Linha = { id: string; nome: string; vendidos: number; total: number };

/** Dica que aparece com mouse, toque ou teclado; o mesmo valor está na tabela. */
function Dica({ children }: { children: React.ReactNode }) {
  return <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden w-max max-w-48 -translate-x-1/2 rounded bg-marrom px-2 py-1 text-xs text-white group-hover:block group-focus-visible:block">{children}</span>;
}

function EmTabela({ cabecalho, linhas }: { cabecalho: [string, string]; linhas: [string, string][] }) {
  return (
    <details className="mt-4 text-sm">
      <summary className="link w-fit">Ver em tabela</summary>
      <div className="mt-2 max-h-72 overflow-y-auto">
        <table className="w-full text-left">
          <thead><tr className="border-b border-kraft"><th className="py-1.5">{cabecalho[0]}</th><th className="py-1.5 text-right">{cabecalho[1]}</th></tr></thead>
          <tbody>{linhas.map(([a, b], i) => <tr key={i} className="border-b border-kraft/50"><td className="py-1.5">{a}</td><td className="py-1.5 text-right tabular-nums">{b}</td></tr>)}</tbody>
        </table>
      </div>
    </details>
  );
}

export function Distribuicao({ vendidos, disponiveis }: { vendidos: number; disponiveis: number }) {
  const total = vendidos + disponiveis;
  if (!total) return null;
  const partes = [
    { rotulo: "Vendidos", valor: vendidos, cor: "bg-laranja text-white" },
    { rotulo: "Disponíveis", valor: disponiveis, cor: "bg-kraft text-marrom" },
  ];
  return (
    <figure className="mt-5" aria-label={`Distribuição de números: ${inteiro(vendidos)} vendidos e ${inteiro(disponiveis)} disponíveis`}>
      <div className="flex h-7 gap-0.5">
        {partes.filter((p) => p.valor > 0).map((p) => {
          const pct = (100 * p.valor) / total;
          return <div key={p.rotulo} className={`min-w-1 rounded px-2 text-sm font-semibold leading-7 ${p.cor}`} style={{ flexGrow: p.valor, flexBasis: 0 }}>{pct >= 12 && porcento(pct)}</div>;
        })}
      </div>
      <figcaption className="mt-2 flex gap-5 text-sm">
        {partes.map((p) => <span key={p.rotulo} className="flex items-center gap-2"><span className={`size-3 rounded-sm ${p.cor}`} />{p.rotulo}</span>)}
      </figcaption>
    </figure>
  );
}

/** Topo do eixo em um número redondo e par, para a linha do meio também ser inteira. */
function topo(max: number) {
  for (let base = 1; ; base *= 10) for (const m of [2, 4, 10]) if (m * base >= max) return m * base;
}

export function Evolucao({ dias }: { dias: { dia: string; vendas: number }[] }) {
  const max = topo(Math.max(...dias.map((d) => d.vendas)));
  const soma = dias.reduce((s, d) => s + d.vendas, 0);
  return (
    <figure>
      <p className="text-sm text-terra">{soma ? `${plural(soma, "número vendido", "números vendidos")} no período` : "Nenhuma venda neste período."}</p>
      <div className="mt-5 flex h-44 gap-2">
        <div className="relative w-7 text-right text-xs tabular-nums text-terra">
          {[max, max / 2, 0].map((v, i) => <span key={v} className="absolute right-0 -translate-y-1/2" style={{ top: `${i * 50}%` }}>{inteiro(v)}</span>)}
        </div>
        <div className="relative flex flex-1 items-end gap-0.5 border-b border-terra/50">
          {[0, 50].map((t) => <span key={t} className="absolute inset-x-0 h-px bg-kraft/70" style={{ top: `${t}%` }} />)}
          {dias.map((d) => (
            <div key={d.dia} tabIndex={d.vendas ? 0 : -1} aria-label={`${data(d.dia)}: ${d.vendas}`} role="img" className="group relative flex h-full flex-1 items-end justify-center">
              <Dica>{data(d.dia)}<br /><b>{plural(d.vendas, "venda", "vendas")}</b></Dica>
              <div className="w-full max-w-6 rounded-t bg-laranja group-hover:bg-brasa" style={{ height: `${(100 * d.vendas) / max}%` }} />
            </div>
          ))}
        </div>
      </div>
      <div className="mt-1 flex justify-between pl-9 text-xs tabular-nums text-terra">
        {[0, 10, 20, 29].map((i) => <span key={i}>{data(dias[i].dia).slice(0, 5)}</span>)}
      </div>
      <EmTabela cabecalho={["Dia", "Vendas"]} linhas={dias.filter((d) => d.vendas).reverse().map((d) => [data(d.dia), inteiro(d.vendas)])} />
    </figure>
  );
}

export function ColunasParticipantes({ linhas }: { linhas: Linha[] }) {
  return (
    <figure>
      <p className="text-sm text-terra">Números vendidos de 70, na ordem de cadastro</p>
      <div className="mt-5 flex gap-2">
        <div className="relative h-80 w-5 shrink-0 text-right text-xs tabular-nums text-terra">
          {[70, 35, 0].map((v, i) => <span key={v} className="absolute right-0 -translate-y-1/2" style={{ top: `${i * 50}%` }}>{v}</span>)}
        </div>
        <div className="relative min-w-0 flex-1">
          {[0, 50].map((t) => <span key={t} className="absolute inset-x-0 h-px bg-kraft/70" style={{ top: `${t * 3.2}px` }} />)}
          <div className="overflow-x-auto pb-1">
            <div className="flex w-max min-w-full">
              {linhas.map((p) => (
                <Link key={p.id} href={`/admin/participantes/${p.id}`} title={`${p.nome}: ${p.vendidos} de ${p.total}`} aria-label={`${p.nome}: ${p.vendidos} de ${p.total} vendidos`} className="group w-14 shrink-0">
                  <span className="flex h-80 items-end justify-center border-b border-terra/50">
                    <span className="w-6 rounded-t bg-laranja group-hover:bg-brasa" style={{ height: `${(100 * p.vendidos) / p.total}%` }} />
                  </span>
                  <span className="mt-1 block truncate text-center text-xs">{p.nome.split(" ")[0]}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
      <EmTabela cabecalho={["Participante", "Vendidos"]} linhas={linhas.map((p) => [p.nome, `${p.vendidos} de ${p.total}`])} />
    </figure>
  );
}

export function Ranking({ linhas }: { linhas: Linha[] }) {
  const ordem = linhas.filter((p) => p.vendidos > 0).sort((a, b) => b.vendidos - a.vendidos || a.nome.localeCompare(b.nome, "pt-BR"));
  if (!ordem.length) return <p className="mt-2 text-sm text-terra">O ranking aparece depois da primeira venda.</p>;
  return (
    <figure>
      <p className="text-sm text-terra">{ordem.length > 10 ? "Os 10 que mais venderam" : "Quem já vendeu, do maior para o menor"}</p>
      <ol className="mt-4 grid gap-3">
        {ordem.slice(0, 10).map((p) => (
          <li key={p.id} className="grid grid-cols-[2rem_1fr_2.5rem] items-center gap-x-2 text-sm">
            <span className="font-bold tabular-nums text-terra">{1 + ordem.filter((o) => o.vendidos > p.vendidos).length}º</span>
            <Link href={`/admin/participantes/${p.id}`} className="min-w-0 hover:underline">
              <span className="block truncate">{p.nome}</span>
              <span className="mt-1 block h-2 rounded-r bg-laranja" style={{ width: `${(100 * p.vendidos) / p.total}%` }} />
            </Link>
            <span className="text-right font-bold tabular-nums">{p.vendidos}</span>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-sm"><Link className="link" href="/admin/relatorios?tipo=ranking">Ver ranking completo</Link></p>
    </figure>
  );
}
