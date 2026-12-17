import type { Metadata } from "next";
import Link from "next/link";
import { FormNovaSenha } from "@/componentes/conta";
import { Quadro } from "@/componentes/quadro";
import { um, type Parametros } from "@/lib/busca";
import { obterPerfil } from "@/lib/sessao";

export const metadata: Metadata = { title: "Criar nova senha", robots: { index: false } };

export default async function Pagina({ searchParams }: { searchParams: Promise<Parametros> }) {
  const tokenHash = um(await searchParams, "token_hash").slice(0, 200);
  const podeTrocar = tokenHash || (await obterPerfil());
  return (
    <Quadro titulo="Criar nova senha">
      {podeTrocar ? <FormNovaSenha tokenHash={tokenHash} /> : <>
        <p className="mb-4">Este link venceu ou já foi usado.</p>
        <Link href="/recuperar-senha" className="botao botao-principal">Pedir outro link</Link>
      </>}
    </Quadro>
  );
}
