import type { Metadata } from "next";
import { Progresso } from "@/componentes/basicos";
import { Cartela, type NumeroCartela } from "@/componentes/cartela";
import { porcento } from "@/lib/formato";
import { um, type Parametros } from "@/lib/busca";
import { exigirParticipante } from "@/lib/sessao";

export const metadata: Metadata = { title: "Minha cartela" };

export default async function Pagina({ searchParams }: { searchParams: Promise<Parametros> }) {
  const { supabase, eu } = await exigirParticipante();
  const [numeros, info] = await Promise.all([
    supabase.from("vw_numeros").select("numero, status, comprador, telefone, email, vendida_em").order("numero").returns<NumeroCartela[]>(),
    supabase.rpc("info_publica").maybeSingle<{ modo: string }>(),
  ]);
  if (numeros.error) throw new Error(numeros.error.message);
  const boasVindas = um(await searchParams, "boasvindas") === "1" && eu.vendidos === 0;
  return (
    <>
      <section className="selo mb-6"><div className="px-1 sm:px-3">
        <h1>{eu.nome}</h1>
        {boasVindas && <p className="mt-1">Conta ativada. Toque em um número livre para registrar seu primeiro comprador.</p>}
        <dl className="mt-4 grid grid-cols-3 gap-2 text-center sm:max-w-md sm:text-left">
          <div><dd className="text-2xl font-bold">{eu.vendidos}</dd><dt className="text-sm text-terra">Vendidos</dt></div>
          <div><dd className="text-2xl font-bold">{eu.disponiveis}</dd><dt className="text-sm text-terra">Disponíveis</dt></div>
          <div><dd className="text-2xl font-bold">{eu.total}</dd><dt className="text-sm text-terra">Total</dt></div>
        </dl>
        <div className="mt-4 flex items-center gap-3">
          <Progresso valor={eu.percentual} rotulo="Progresso das suas vendas" grosso />
          <span className="font-bold tabular-nums">{porcento(eu.percentual)}</span>
        </div>
        {eu.disponiveis === 0 && <p className="mt-3 font-semibold text-mata">Você vendeu os 70 números. Cartela completa!</p>}
      </div></section>
      <Cartela numeros={numeros.data} pausada={info.data?.modo === "pausada"} />
    </>
  );
}
