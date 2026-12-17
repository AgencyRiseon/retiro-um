import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FormEntrar } from "@/componentes/conta";
import { Quadro } from "@/componentes/quadro";
import { obterPerfil } from "@/lib/sessao";
import { um, type Parametros } from "@/lib/busca";

export const metadata: Metadata = { title: "Entrar" };
const AVISOS: Record<string, string> = {
  ativada: "Conta ativada. Entre com o e-mail e a senha que você criou.",
  senha: "Senha alterada. Entre com a nova senha.",
};

export default async function Pagina({ searchParams }: { searchParams: Promise<Parametros> }) {
  if ((await obterPerfil())?.papel === "participante") redirect("/central");
  const aviso = AVISOS[um(await searchParams, "aviso")];
  return (
    <Quadro titulo="Acesso dos participantes">
      {aviso && <p role="status" className="mb-4 rounded-md bg-folha px-3 py-2 text-sm font-semibold text-mata">{aviso}</p>}
      <FormEntrar area="participante" />
      <p className="mt-5 border-t border-kraft pt-4 text-sm text-terra">Primeiro acesso? Use o link de convite que a organização enviou para você. Ainda não se inscreveu? <Link className="link" href="/inscricao">Faça sua inscrição</Link>.</p>
    </Quadro>
  );
}
