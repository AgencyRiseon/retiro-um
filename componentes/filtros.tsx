import { Search } from "lucide-react";
import Link from "next/link";

export function Filtros({ base, ativo, children }: { base: string; ativo: boolean; children: React.ReactNode }) {
  return (
    <form action={base} className="painel mb-4 flex flex-wrap items-end gap-3 p-4">
      {children}
      <button className="botao botao-principal"><Search size={16} aria-hidden />Filtrar</button>
      {ativo && <Link href={base} className="link self-center text-sm">Limpar filtros</Link>}
    </form>
  );
}
export function Texto({ nome, rotulo, valor, dica, tipo = "search" }: { nome: string; rotulo: string; valor: string; dica?: string; tipo?: "search" | "date" }) {
  return (
    <label className={tipo === "date" ? "min-w-0 flex-1 sm:w-40 sm:flex-none" : "min-w-52 flex-1"}>
      <span className="rotulo">{rotulo}</span>
      <input type={tipo} name={nome} defaultValue={valor} placeholder={dica} className="campo" />
    </label>
  );
}
export function Escolha({ nome, rotulo, valor, opcoes, todos = "Todos" }: { nome: string; rotulo: string; valor: string; todos?: string; opcoes: readonly (readonly [string, string])[] }) {
  return (
    <label className="w-full sm:w-auto sm:max-w-60">
      <span className="rotulo">{rotulo}</span>
      <select name={nome} defaultValue={valor} className="campo">
        <option value="">{todos}</option>
        {opcoes.map(([v, r]) => <option key={v} value={v}>{r}</option>)}
      </select>
    </label>
  );
}
export function Periodo({ de, ate }: { de: string; ate: string }) {
  return (
    <div className="flex w-full gap-3 sm:w-auto">
      <Texto nome="de" rotulo="De" tipo="date" valor={de} />
      <Texto nome="ate" rotulo="Até" tipo="date" valor={ate} />
    </div>
  );
}
