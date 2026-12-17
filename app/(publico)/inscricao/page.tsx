import type { Metadata } from "next";
import Link from "next/link";
import { FormInscricao } from "@/componentes/form-inscricao";
import { Quadro } from "@/componentes/quadro";

export const metadata: Metadata = { title: "Inscrição" };
export default function Pagina() {
  return (
    <Quadro titulo="Inscrição">
      <p className="mb-4">Preencha os dados de quem vai participar do retiro.</p>
      <FormInscricao />
      <p className="mt-5 text-sm">Já tem conta? <Link className="link" href="/entrar">Entrar</Link></p>
    </Quadro>
  );
}
