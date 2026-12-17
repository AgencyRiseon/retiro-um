import { LogOut } from "lucide-react";
import { FaixaModo, Logo } from "@/componentes/basicos";
import { AbasCentral } from "@/componentes/navegacao";
import { sair } from "@/lib/acoes/conta";
import { exigirParticipante } from "@/lib/sessao";

// Área com dados pessoais: nunca pré-renderizar nem guardar em cache.
export const dynamic = "force-dynamic";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const { supabase } = await exigirParticipante();
  const { data } = await supabase.rpc("info_publica").maybeSingle<{ modo: string }>();
  return (
    <div className="min-h-dvh pb-24 sm:pb-10">
      <FaixaModo modo={data?.modo ?? "teste"} />
      <header className="bg-sol">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3">
          <Logo largura={110} />
          <div className="flex items-center gap-2">
            <AbasCentral />
            <form action={sair}><button className="botao botao-mini botao-secundario"><LogOut size={16} aria-hidden />Sair</button></form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-5 sm:py-8">{children}</main>
    </div>
  );
}
