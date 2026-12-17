"use client";

import { ChartColumn, ClipboardList, FileSpreadsheet, Grid3x3, LayoutGrid, Menu, ReceiptText, Settings, ShoppingBag, Users, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const CENTRAL = [["/central", "Cartela", LayoutGrid], ["/central/vendas", "Vendas", ReceiptText]] as const;

export function AbasCentral() {
  const aqui = usePathname();
  return (
    <nav aria-label="Central" className="fixed inset-x-0 bottom-0 z-10 flex border-t border-kraft bg-papel pb-[env(safe-area-inset-bottom)] sm:static sm:gap-2 sm:border-0 sm:bg-transparent sm:pb-0">
      {CENTRAL.map(([href, rotulo, Icone]) => (
        <Link key={href} href={href} aria-current={aqui === href ? "page" : undefined}
          className={`flex flex-1 flex-col items-center gap-1 py-2.5 text-sm font-semibold sm:flex-row sm:rounded-md sm:px-3 sm:py-1.5 ${aqui === href ? "text-brasa sm:bg-papel" : "text-terra sm:text-marrom"}`}>
          <Icone size={20} aria-hidden />{rotulo}
        </Link>
      ))}
    </nav>
  );
}

const ADMIN = [
  ["/adm", "Dashboard", ChartColumn], ["/adm/inscricoes", "Inscrições", ClipboardList], ["/adm/participantes", "Participantes", Users], ["/adm/numeros", "Números", Grid3x3],
  ["/adm/vendas", "Vendas", ReceiptText], ["/adm/compradores", "Compradores", ShoppingBag],
  ["/adm/relatorios", "Relatórios", FileSpreadsheet], ["/adm/configuracoes", "Configurações", Settings],
] as const;

export function MenuAdmin({ logo, rodape, inscricoes }: { inscricoes: number; logo: React.ReactNode; rodape: React.ReactNode }) {
  const aqui = usePathname();
  const [aberto, setAberto] = useState(false);
  return (
    <aside className="bg-marrom text-white md:sticky md:top-0 md:flex md:h-dvh md:w-60 md:shrink-0 md:flex-col md:overflow-y-auto">
      <div className="flex items-center justify-between px-4 py-3 md:px-5 md:py-6">
        {logo}
        <button type="button" onClick={() => setAberto(!aberto)} aria-expanded={aberto} aria-controls="menu-admin" className="flex items-center gap-2 p-3 -mr-3 font-semibold md:hidden">
          {aberto ? <X size={22} aria-hidden /> : <Menu size={22} aria-hidden />}Menu
        </button>
      </div>
      <div id="menu-admin" className={`${aberto ? "block" : "hidden"} md:flex md:flex-1 md:flex-col`}>
        <nav aria-label="Administração" className="grid gap-1 px-3">
          {ADMIN.map(([href, rotulo, Icone]) => {
            const ativo = href === "/adm" ? aqui === href : aqui.startsWith(href);
            return (
              <Link key={href} href={href} onClick={() => setAberto(false)} aria-current={ativo ? "page" : undefined}
                className={`flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-semibold ${ativo ? "bg-sol text-marrom" : "hover:bg-white/10"}`}>
                <Icone size={18} aria-hidden />{rotulo}
                {href === "/adm/inscricoes" && inscricoes > 0 && (
                  <span className="ml-auto rounded-full bg-laranja px-2 py-0.5 text-xs text-white">{inscricoes}<span className="sr-only"> esperando</span></span>
                )}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto px-3 py-4">{rodape}</div>
      </div>
    </aside>
  );
}

/** Mantém os indicadores atuais: recarrega ao voltar para a aba e a cada 30 s com ela visível. */
export function AtualizacaoAutomatica() {
  const { refresh } = useRouter();
  useEffect(() => {
    const atualizar = () => { if (document.visibilityState === "visible") refresh(); };
    const t = setInterval(atualizar, 30_000);
    document.addEventListener("visibilitychange", atualizar);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", atualizar); };
  }, [refresh]);
  return null;
}
