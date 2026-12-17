import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FormEntrar } from "@/componentes/conta";
import { Quadro } from "@/componentes/quadro";
import { um, type Parametros } from "@/lib/busca";
import { obterPerfil } from "@/lib/sessao";

// Fica em (publico) para não herdar o layout de app/adm, que exige sessão.
export const metadata: Metadata = { title: "Painel do administrador", robots: { index: false } };

export default async function Pagina({ searchParams }: { searchParams: Promise<Parametros> }) {
  if ((await obterPerfil())?.papel === "admin") redirect("/adm");
  const senhaNova = um(await searchParams, "aviso") === "senha";
  return (
    <Quadro titulo="Painel do administrador" escuro>
      {senhaNova && <p role="status" className="mb-4 rounded-md bg-folha px-3 py-2 text-sm font-semibold text-mata">Senha alterada. Entre com a nova senha.</p>}
      <FormEntrar area="admin" />
    </Quadro>
  );
}
