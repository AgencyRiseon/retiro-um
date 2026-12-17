import type { Metadata } from "next";
import Link from "next/link";
import { FormRecuperar } from "@/componentes/conta";
import { Quadro } from "@/componentes/quadro";

export const metadata: Metadata = { title: "Recuperar senha" };
export default function Pagina() {
  return (
    <Quadro titulo="Recuperar senha">
      <p className="mb-4">Informe o e-mail da sua conta. Enviaremos um link para você criar outra senha.</p>
      <FormRecuperar />
      <p className="mt-5 text-sm"><Link className="link" href="/entrar">Voltar para a entrada</Link></p>
    </Quadro>
  );
}
