import type { Metadata } from "next";
import { FormCadastro } from "@/componentes/form-participante";
import { exigirAdmin } from "@/lib/sessao";

export const metadata: Metadata = { title: "Cadastrar participante" };
export default async function Pagina() {
  await exigirAdmin();
  return <><h1 className="mb-5">Cadastrar participante</h1><FormCadastro /></>;
}
