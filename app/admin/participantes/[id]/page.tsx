import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AcoesParticipante } from "@/componentes/acoes-participante";
import { EtiquetaSituacao, Progresso } from "@/componentes/basicos";
import { uuid } from "@/lib/busca";
import { data, dataHora, numero4, porcento, telefone } from "@/lib/formato";
import { exigirAdmin } from "@/lib/sessao";
import type { LinhaNumero, LinhaParticipante } from "@/lib/tipos";

export const metadata: Metadata = { title: "Participante" };

export default async function Pagina({ params }: { params: Promise<{ id: string }> }) {
  const { supabase } = await exigirAdmin();
  const id = uuid((await params).id);
  if (!id) notFound();
  const [resumo, ficha, numeros, convite] = await Promise.all([
    supabase.from("vw_participantes").select("*").eq("id", id).maybeSingle<LinhaParticipante>(),
    supabase.from("participantes").select("endereco, nome_pai, nome_mae").eq("id", id).maybeSingle<{ endereco: string; nome_pai: string; nome_mae: string }>(),
    supabase.from("vw_numeros").select("numero, status, comprador").eq("participante_id", id).order("numero").returns<Pick<LinhaNumero, "numero" | "status" | "comprador">[]>(),
    supabase.from("convites").select("expira_em, usado_em, revogado_em").eq("participante_id", id).order("criado_em", { ascending: false }).limit(1).maybeSingle<{ expira_em: string; usado_em: string | null; revogado_em: string | null }>(),
  ]);
  const erro = resumo.error ?? ficha.error ?? numeros.error ?? convite.error;
  if (erro) throw new Error(erro.message);
  if (!resumo.data || !ficha.data) notFound();
  const p = resumo.data, f = ficha.data, c = convite.data;
  const situacaoConvite = !c ? "Nenhum" : c.usado_em ? `Usado em ${dataHora(c.usado_em)}` : c.revogado_em ? "Revogado"
    : new Date(c.expira_em) <= new Date() ? `Venceu em ${dataHora(c.expira_em)}` : `Aguardando ativação, válido até ${dataHora(c.expira_em)}`;
  const dados = [
    ["Telefone", telefone(p.telefone)], ["E-mail", p.email ?? "Definido na ativação"], ["Nascimento", data(p.data_nascimento)],
    ["Endereço", f.endereco], ["Nome do pai", f.nome_pai], ["Nome da mãe", f.nome_mae],
    ["Cadastro", dataHora(p.criado_em)], ["Convite", situacaoConvite],
  ];
  return (
    <>
      <p className="mb-2 text-sm"><Link className="link" href="/admin/participantes">Participantes</Link></p>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <h1 className="flex flex-wrap items-center gap-3">{p.nome}<span className="font-sans text-base"><EtiquetaSituacao situacao={p.situacao} /></span></h1>
        <AcoesParticipante id={p.id} nome={p.nome} situacao={p.situacao} ativada={Boolean(p.ativado_em)} />
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[1fr_1.6fr]">
        <section className="painel p-5">
          <h2 className="mb-3">Dados cadastrais</h2>
          <dl className="grid gap-3">{dados.map(([r, v]) => <div key={r}><dt className="text-sm text-terra">{r}</dt><dd className="break-words">{v}</dd></div>)}</dl>
        </section>
        <section className="painel p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2>Números {numero4(p.primeiro)} a {numero4(p.ultimo)}</h2>
            <p className="text-sm">{p.vendidos} vendidos, {p.disponiveis} disponíveis ({porcento(p.percentual)})</p>
          </div>
          <div className="my-4"><Progresso valor={p.percentual} rotulo={`Progresso de ${p.nome}`} /></div>
          <ul className="grid grid-cols-5 gap-1.5 sm:grid-cols-7 xl:grid-cols-10">
            {numeros.data!.map((n) => (
              <li key={n.numero}>
                <Link href={`/admin/numeros?numero=${n.numero}&ver=${n.numero}`} title={n.comprador ?? "Disponível"}
                  aria-label={`Número ${numero4(n.numero)}, ${n.status === "vendido" ? `vendido para ${n.comprador}` : "disponível"}`}
                  className={`bilhete !min-h-10 !text-sm ${n.status === "vendido" ? "bilhete-vendido" : "bilhete-livre"}`}>{numero4(n.numero)}</Link>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm"><Link className="link" href={`/admin/vendas?participante=${p.id}`}>Ver vendas de {p.nome.split(" ")[0]}</Link></p>
        </section>
      </div>
    </>
  );
}
