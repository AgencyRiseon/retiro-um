import type { Metadata } from "next";
import Link from "next/link";
import { Vazio } from "@/componentes/basicos";
import { termoBusca, um, type Parametros } from "@/lib/busca";
import { dataHora, numero4, telefone } from "@/lib/formato";
import { exigirParticipante } from "@/lib/sessao";

export const metadata: Metadata = { title: "Minhas vendas" };
type Venda = { id: string; numero: number; comprador: string; telefone: string; email: string; vendida_em: string; situacao: string; motivo_cancelamento: string | null };

export default async function Pagina({ searchParams }: { searchParams: Promise<Parametros> }) {
  const { supabase } = await exigirParticipante();
  const q = um(await searchParams, "q");
  let consulta = supabase.from("vw_vendas").select("id, numero, comprador, telefone, email, vendida_em, situacao, motivo_cancelamento").order("vendida_em", { ascending: false });
  const termo = termoBusca(q);
  if (termo) consulta = /^\d{1,4}$/.test(q.trim()) ? consulta.eq("numero", Number(q)) : consulta.ilike("busca", termo);
  const { data, error } = await consulta.returns<Venda[]>();
  if (error) throw new Error(error.message);
  return (
    <>
      <h1 className="mb-4">Minhas vendas</h1>
      <form className="mb-4 flex gap-2">
        <input className="campo" type="search" name="q" defaultValue={q} aria-label="Buscar por comprador ou número" placeholder="Comprador ou número" />
        <button className="botao botao-principal">Buscar</button>
      </form>
      <div className="painel">
        {data.length === 0 ? (
          q ? <Vazio titulo="Nenhuma venda encontrada"><Link className="link" href="/central/vendas">Limpar busca</Link></Vazio>
            : <Vazio titulo="Você ainda não registrou vendas"><Link className="link" href="/central">Escolher um número na cartela</Link></Vazio>
        ) : (
          <table className="tabela">
            <thead><tr><th>Número</th><th>Comprador</th><th>Telefone</th><th>E-mail</th><th>Data da venda</th></tr></thead>
            <tbody>
              {data.map((v) => (
                <tr key={v.id}>
                  <td className="titulo font-semibold">
                    <span className={v.situacao === "cancelada" ? "line-through" : ""}>{numero4(v.numero)}</span>
                    {v.situacao === "cancelada" && <span className="etiqueta etiqueta-alerta ml-2" title={v.motivo_cancelamento ?? ""}>Cancelada</span>}
                  </td>
                  <td data-rotulo="Comprador">{v.comprador}</td>
                  <td data-rotulo="Telefone"><a className="link" href={`tel:+55${v.telefone}`}>{telefone(v.telefone)}</a></td>
                  <td data-rotulo="E-mail">{v.email}</td>
                  <td data-rotulo="Data da venda" className="tabular-nums">{dataHora(v.vendida_em)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
