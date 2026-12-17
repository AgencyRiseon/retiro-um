"use client";

import { CircleAlert, CircleCheck, X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useState } from "react";

type Aviso = { id: number; ok: boolean; texto: string };
const Contexto = createContext<(ok: boolean, texto: string) => void>(() => {});
export const useAviso = () => useContext(Contexto);

/** Mensagens de sucesso e erro, no topo, lidas por leitores de tela. */
export function Avisos({ children }: { children: React.ReactNode }) {
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const avisar = useCallback((ok: boolean, texto: string) => setAviso({ id: Date.now(), ok, texto }), []);
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), aviso.ok ? 5000 : 9000);
    return () => clearTimeout(t);
  }, [aviso]);
  return (
    <Contexto value={avisar}>
      {children}
      <div role="status" aria-live="polite" className="fixed inset-x-3 top-3 z-50 flex justify-center pointer-events-none">
        {aviso && (
          <div key={aviso.id} className={`pointer-events-auto flex items-start gap-3 max-w-md rounded-md px-4 py-3 text-sm font-semibold text-white shadow-lg ${aviso.ok ? "bg-mata" : "bg-vermelho"}`}>
            {aviso.ok ? <CircleCheck size={20} className="shrink-0" aria-hidden /> : <CircleAlert size={20} className="shrink-0" aria-hidden />}
            <span>{aviso.texto}</span>
            <button type="button" onClick={() => setAviso(null)} aria-label="Fechar aviso" className="-m-2 p-2"><X size={16} aria-hidden /></button>
          </div>
        )}
      </div>
    </Contexto>
  );
}
