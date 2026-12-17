"use client";

import { LoaderCircle, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { useAviso } from "./avisos";
import type { Resultado } from "@/lib/resultado";

export function Modal({ titulo, aoFechar, children }: { titulo: string; aoFechar: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    return () => d?.close();
  }, []);
  return (
    <dialog ref={ref} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); aoFechar(); }}
      onClick={(e) => { if (e.target === e.currentTarget) aoFechar(); }}
      className="w-[min(32rem,calc(100vw-1.5rem))] max-h-[calc(100dvh-1.5rem)] overflow-y-auto rounded-lg bg-papel p-0 text-marrom">
      <div className="p-5">
        <div className="flex items-start justify-between gap-3 mb-4">
          <h2 id={id} className="text-xl">{titulo}</h2>
          <button type="button" onClick={aoFechar} aria-label="Fechar" className="-mr-2 -mt-2 p-3 rounded-md hover:bg-bege"><X size={20} aria-hidden /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

/** Botão que pede confirmação antes de executar uma ação do servidor. */
export function BotaoConfirmar({ rotulo, titulo, explicacao, confirmar, acao, className = "botao-secundario", perigo }: {
  rotulo: React.ReactNode; titulo: string; explicacao: string; confirmar: string;
  acao: () => Promise<Resultado<unknown>>; className?: string; perigo?: boolean;
}) {
  const [aberto, setAberto] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const avisar = useAviso();
  async function executar() {
    setOcupado(true);
    try {
      const r = await acao();
      avisar(r.ok, r.mensagem);
      setAberto(false);
    } catch {
      avisar(false, "Sem conexão com o servidor. Confira a internet e tente de novo.");
    } finally { setOcupado(false); }
  }
  return (
    <>
      <button type="button" className={`botao ${className}`} onClick={() => setAberto(true)}>{rotulo}</button>
      {aberto && (
        <Modal titulo={titulo} aoFechar={() => !ocupado && setAberto(false)}>
          <p className="mb-5">{explicacao}</p>
          <div className="flex flex-wrap gap-2 justify-end">
            <button type="button" className="botao botao-secundario" onClick={() => setAberto(false)} disabled={ocupado}>Voltar</button>
            <button type="button" className={`botao ${perigo ? "botao-perigo" : "botao-principal"}`} onClick={executar} disabled={ocupado}>
              {ocupado && <LoaderCircle size={18} className="animate-spin" aria-hidden />}{confirmar}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
