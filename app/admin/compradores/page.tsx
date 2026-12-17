import type { Metadata } from "next";
import Link from "next/link";
import { Paginacao, POR_PAGINA, Vazio } from "@/componentes/basicos";
import { Filtros, Texto } from "@/componentes/filtros";
import { pagina, termoBusca, um, type Parametros } from "@/lib/busca";
import { dataHora, numero4, telefone } from "@/lib/formato";
import { exigirAdmin } from "@/lib/sessao";
import type { LinhaComprador } from "@/lib/tipos";

export const metadata: Metadata = { title: "Compradores" };

export default async function Pagina({ searchParams }: { searchParams: Promise<Parametros> }) {
  const { supabase } = await exigirAdmin();
  const p = await searchParams;
  const q = um(p, "q"), pag = pagina(p), termo = termoBusca(q);
  let c = supabase.from("vw_compradores").select("*", { count: "exact" }).order("nome").order("id").range((pag - 1) * POR_PAGINA, pag * POR_PAGINA - 1);
  if (termo) c = c.ilike("busca", termo);
  const { data: linhas, count, error } = await c.returns<LinhaComprador[]>();
  if (error && error.code !== "PGRST103") throw new Error(error.message);
  return (
    <>
      <h1 className="mb-5">Compradores</h1>
      <Filtros base="/admin/compradores" ativo={Boolean(q)}><Texto nome="q" rotulo="Nome, telefone ou e-mail" valor={q} /></Filtros>
      <div className="painel">
        {!linhas?.length ? (q
          ? <Vazio titulo="Nenhum comprador encontrado"><Link className="link" href="/admin/compradores">Limpar busca</Link></Vazio>
          : <Vazio titulo="Nenhum comprador registrado">Os compradores são registrados pelos participantes, na central de cada um.</Vazio>
        ) : <>
          <table className="tabela">
            <thead><tr><th>Nome</th><th>Telefone</th><th>E-mail</th><th>Números</th><th>Registrado por</th><th>Última compra</th></tr></thead>
            <tbody>
              {linhas.map((l) => (
                <tr key={l.id}>
                  <td className="titulo font-semibold">{l.nome}</td>
                  <td data-rotulo="Telefone" className="whitespace-nowrap">{telefone(l.telefone)}</td>
                  <td data-rotulo="E-mail">{l.email}</td>
                  <td data-rotulo="Números" className="tabular-nums">{l.numeros.map(numero4).join(", ")}</td>
                  <td data-rotulo="Registrado por"><Link className="hover:underline" href={`/admin/participantes/${l.participante_id}`}>{l.participante}</Link></td>
                  <td data-rotulo="Última compra" className="whitespace-nowrap tabular-nums">{dataHora(l.ultima_compra)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Paginacao base="/admin/compradores" params={p} pagina={pag} total={count ?? 0} />
        </>}
      </div>
    </>
  );
}
