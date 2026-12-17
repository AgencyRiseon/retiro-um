import type { Metadata } from "next";
import { LogOut } from "lucide-react";
import { FaixaModo, Logo } from "@/componentes/basicos";
import { MenuAdmin } from "@/componentes/navegacao";
import { sairDoPainel } from "@/lib/acoes/conta";
import { exigirAdmin } from "@/lib/sessao";

export const metadata: Metadata = { title: { default: "Painel", template: "%s | Painel RETiro UM" }, robots: { index: false } };

// Área com dados pessoais: nunca pré-renderizar nem guardar em cache.
export const dynamic = "force-dynamic";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const { perfil, supabase } = await exigirAdmin();
  const [{ data }, { count }] = await Promise.all([
    supabase.from("configuracoes").select("modo").maybeSingle<{ modo: string }>(),
    supabase.from("inscricoes").select("id", { count: "exact", head: true }).eq("situacao", "pendente"),
  ]);
  return (
    <div className="md:flex">
      <MenuAdmin inscricoes={count ?? 0} logo={<Logo largura={140} className="w-28 md:w-40 h-auto" />} rodape={
        <form action={sairDoPainel} className="border-t border-white/20 pt-3">
          <p className="truncate px-3 pb-1 text-sm text-kraft">{perfil.nome}</p>
          <button className="flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-sm font-semibold hover:bg-white/10"><LogOut size={18} aria-hidden />Sair</button>
        </form>} />
      <div className="min-w-0 flex-1">
        <FaixaModo modo={data?.modo ?? "teste"} />
        <main className="mx-auto max-w-7xl px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>
    </div>
  );
}
