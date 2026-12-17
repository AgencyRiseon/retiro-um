import type { Metadata } from "next";
import Link from "next/link";
import { FormRecuperar } from "@/componentes/conta";
import { Quadro } from "@/componentes/quadro";
import { um, type Parametros } from "@/lib/busca";

export const metadata: Metadata = { title: "Recuperar senha" };
export default async function Pagina({ searchParams }: { searchParams: Promise<Parametros> }) {
  const volta = um(await searchParams, "area") === "adm" ? "/adm/entrar" : "/entrar";
  return (
    <Quadro titulo="Recuperar senha">
      <p className="mb-4">Informe o e-mail da sua conta. Enviaremos um link para você criar outra senha.</p>
      <FormRecuperar />
      <p className="mt-5 text-sm"><Link className="link" href={volta}>Voltar para a entrada</Link></p>
    </Quadro>
  );
}
