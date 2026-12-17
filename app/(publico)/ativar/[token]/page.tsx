import type { Metadata } from "next";
import Link from "next/link";
import { FormAtivar } from "@/componentes/conta";
import { Quadro } from "@/componentes/quadro";
import { formatoValido, hashDoToken } from "@/lib/convite";
import { clienteSecreto } from "@/lib/supabase/secreto";

export const metadata: Metadata = { title: "Ativar conta", robots: { index: false } };
export const dynamic = "force-dynamic";

const PROBLEMAS: Record<string, string> = {
  invalido: "Não encontramos este convite. Confira se o link foi copiado inteiro ou peça um novo à organização.",
  usado: "Este convite já foi utilizado. Se a conta é sua, entre com seu e-mail e senha.",
  revogado: "Este convite foi cancelado. Peça um novo à organização.",
  expirado: "Este convite venceu. Peça um novo à organização.",
};

export default async function Pagina({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  let situacao = "invalido", nome = "";
  if (formatoValido(token)) {
    const { data, error } = await clienteSecreto()
      .rpc("servidor_consultar_convite", { p_token_hash: hashDoToken(token) }).maybeSingle<{ situacao: string; nome: string | null }>();
    if (error) throw new Error(`Falha ao consultar convite: ${error.message}`);
    situacao = data?.situacao ?? "invalido";
    nome = data?.nome ?? "";
  }
  if (situacao !== "valido") {
    return (
      <Quadro titulo="Convite indisponível">
        <p className="mb-5">{PROBLEMAS[situacao]}</p>
        <Link href="/entrar" className="botao botao-principal">Ir para a entrada</Link>
      </Quadro>
    );
  }
  return <Quadro titulo="Ative sua conta"><FormAtivar token={token} nome={nome} /></Quadro>;
}
