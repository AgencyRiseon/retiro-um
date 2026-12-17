import Link from "next/link";
import { Logo } from "./basicos";

/** Moldura das telas de acesso: um selo sobre o amarelo da arte. */
export function Quadro({ titulo, escuro, children }: { titulo: string; escuro?: boolean; children: React.ReactNode }) {
  return (
    <main className={`min-h-dvh ${escuro ? "bg-marrom" : "bg-sol"} px-4 py-8 flex flex-col items-center sm:justify-center gap-6`}>
      <Link href="/" aria-label="Página inicial do RETiro UM"><Logo largura={220} /></Link>
      <div className="selo w-full max-w-md"><div className="px-2 py-3 sm:px-5">
        <h1 className="mb-5">{titulo}</h1>
        {children}
      </div></div>
    </main>
  );
}
