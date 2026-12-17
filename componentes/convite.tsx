"use client";

import { Copy, MessageCircle } from "lucide-react";
import { useRef } from "react";
import type { DadosConvite } from "@/lib/acoes/admin";
import { dataHora, linkWhatsApp } from "@/lib/formato";
import { useAviso } from "./avisos";

export function PainelConvite({ dados }: { dados: DadosConvite }) {
  const campo = useRef<HTMLInputElement>(null);
  const avisar = useAviso();
  async function copiar() {
    try {
      await navigator.clipboard.writeText(dados.link);
      avisar(true, "Link copiado.");
    } catch {
      campo.current?.select();
      avisar(false, "O navegador não permitiu copiar. O link está selecionado: copie com Ctrl+C.");
    }
  }
  return (
    <div className="grid gap-4">
      <label>
        <span className="rotulo">Link de ativação de {dados.nome}</span>
        <input ref={campo} readOnly value={dados.link} onFocus={(e) => e.currentTarget.select()} className="campo text-sm" />
      </label>
      <p className="text-sm text-terra">Válido até {dataHora(dados.expiraEm)} e só funciona uma vez. Quem tiver este link pode ativar a conta: envie apenas para a própria pessoa.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="botao botao-principal" onClick={copiar}><Copy size={18} aria-hidden />Copiar link</button>
        <a className="botao botao-whatsapp" href={linkWhatsApp(dados.telefone, dados.nome, dados.link)} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} aria-hidden />Enviar pelo WhatsApp</a>
      </div>
    </div>
  );
}
