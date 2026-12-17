import type { Metadata } from "next";
import Link from "next/link";
import { Paginacao, POR_PAGINA, Vazio } from "@/componentes/basicos";
import { LinhaDeNumero } from "@/componentes/numero-admin";
import { Escolha, Filtros, Texto } from "@/componentes/filtros";
import { opcao, pagina, um, uuid, type Parametros } from "@/lib/busca";
import { opcoesParticipantes } from "@/lib/consultas";
import { exigirAdmin } from "@/lib/sessao";
import type { LinhaNumero } from "@/lib/tipos";

export const metadata: Metadata = { title: "Números" };

export default async function Pagina({ searchParams }: { searchParams: Promise<Parametros> }) {
  const { supabase } = await exigirAdmin();
  const p = await searchParams;
  const digitado = um(p, "numero").trim(), numero = /^\d{1,9}$/.test(digitado) ? Number(digitado) : null;
  const participante = uuid(um(p, "participante")), status = opcao(p, "status", ["disponivel", "vendido"] as const), pag = pagina(p);
  let c = supabase.from("vw_numeros").select("*", { count: "exact" }).order("numero").range((pag - 1) * POR_PAGINA, pag * POR_PAGINA - 1);
  if (numero !== null) c = c.eq("numero", numero);
  if (participante) c = c.eq("participante_id", participante);
  if (status) c = c.eq("status", status);
  const [{ data: linhas, count, error }, opcoes] = await Promise.all([c.returns<LinhaNumero[]>(), opcoesParticipantes(supabase)]);
  if (error && error.code !== "PGRST103") throw new Error(error.message);
  const filtrado = Boolean(digitado || participante || status), ver = Number(um(p, "ver"));
  return (
    <>
      <h1 className="mb-5">Números</h1>
      <Filtros base="/admin/numeros" ativo={filtrado}>
        <Texto nome="numero" rotulo="Número" valor={digitado} dica="Ex.: 0071" />
        <Escolha nome="participante" rotulo="Participante responsável" valor={participante} opcoes={opcoes} />
        <Escolha nome="status" rotulo="Situação" valor={status} opcoes={[["disponivel", "Disponível"], ["vendido", "Vendido"]]} />
      </Filtros>
      {digitado && numero === null && <p role="alert" className="mb-4 font-semibold text-vermelho">Digite só algarismos no campo Número.</p>}
      <div className="painel">
        {!linhas?.length ? (filtrado
          ? <Vazio titulo="Nenhum número com esses filtros"><Link className="link" href="/admin/numeros">Limpar filtros</Link></Vazio>
          : <Vazio titulo="Nenhum número distribuído">Os números são criados quando você cadastra um participante.</Vazio>
        ) : <>
          <table className="tabela">
            <thead><tr><th>Número</th><th>Participante responsável</th><th>Situação</th><th>Comprador</th><th>Data da venda</th><th><span className="sr-only">Ações</span></th></tr></thead>
            <tbody>{linhas.map((n) => <LinhaDeNumero key={n.numero} n={n} abrir={ver === n.numero} />)}</tbody>
          </table>
          <Paginacao base="/admin/numeros" params={p} pagina={pag} total={count ?? 0} />
        </>}
      </div>
    </>
  );
}
