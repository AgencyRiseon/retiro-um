"use client";

import { Eye, Link2, LoaderCircle, Lock, LockOpen, Pencil, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { definirBloqueio, gerarConvite, obterConvite, revogarConvite, type DadosConvite } from "@/lib/acoes/admin";
import type { Resultado } from "@/lib/resultado";
import type { Situacao } from "@/lib/formato";
import { useAviso } from "./avisos";
import { PainelConvite } from "./convite";
import { BotaoConfirmar, Modal } from "./modal";

export function AcoesParticipante({ id, nome, situacao, ativada, compacto }: { id: string; nome: string; situacao: Situacao; ativada: boolean; compacto?: boolean }) {
  const bloqueado = situacao === "bloqueado";
  const tam = compacto ? "botao-mini xl:!px-2" : "";
  return (
    <div className={`flex gap-1 ${compacto ? "flex-wrap xl:flex-nowrap" : "flex-wrap"}`}>
      {compacto && <Link href={`/admin/participantes/${id}`} className={`botao botao-secundario ${tam}`} title={`Ver detalhes de ${nome}`}><Eye size={16} aria-hidden /><span className="xl:sr-only">Detalhes</span></Link>}
      <Link href={`/admin/participantes/${id}/editar`} className={`botao botao-secundario ${tam}`} title={`Editar ${nome}`}><Pencil size={16} aria-hidden /><span className={compacto ? "xl:sr-only" : ""}>Editar</span></Link>
      {!ativada && !bloqueado && <BotaoConvite id={id} className={tam} compacto={compacto} />}
      <BotaoConfirmar className={`botao-secundario ${tam}`} perigo={!bloqueado}
        rotulo={<>{bloqueado ? <LockOpen size={16} aria-hidden /> : <Lock size={16} aria-hidden />}<span className={compacto ? "xl:sr-only" : ""}>{bloqueado ? "Reativar" : "Bloquear"}</span></>}
        titulo={bloqueado ? `Reativar ${nome}?` : `Bloquear ${nome}?`}
        explicacao={bloqueado
          ? "A pessoa volta a acessar a central e a registrar vendas. Os números e as vendas continuam os mesmos."
          : "A pessoa perde o acesso na hora e não registra novas vendas. Os números e as vendas já feitas são preservados."}
        confirmar={bloqueado ? "Reativar" : "Bloquear"} acao={() => definirBloqueio(id, !bloqueado)} />
    </div>
  );
}

function BotaoConvite({ id, className, compacto }: { id: string; className: string; compacto?: boolean }) {
  const [aberto, setAberto] = useState(false);
  const [dados, setDados] = useState<DadosConvite | null>(null);
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const avisar = useAviso();

  async function executar(acao: () => Promise<Resultado<DadosConvite>>, avisarSucesso: boolean) {
    setOcupado(true); setErro("");
    try {
      const r = await acao();
      if (r.ok) { setDados(r.dados ?? null); if (avisarSucesso) avisar(true, r.mensagem); }
      else { setDados(null); setErro(r.mensagem); }
    } catch { setErro("Sem conexão com o servidor. Confira a internet e tente de novo."); }
    finally { setOcupado(false); }
  }
  async function revogar() {
    setOcupado(true);
    try {
      const r = await revogarConvite(id);
      avisar(r.ok, r.mensagem);
      if (r.ok) { setDados(null); setErro("Não há convite válido para copiar. Gere um novo."); }
    } catch { setErro("Sem conexão com o servidor. Confira a internet e tente de novo."); }
    finally { setOcupado(false); }
  }
  return (
    <>
      <button type="button" className={`botao botao-secundario ${className}`} title="Convite" onClick={() => { setAberto(true); executar(() => obterConvite(id), false); }}>
        <Link2 size={16} aria-hidden /><span className={compacto ? "xl:sr-only" : ""}>Convite</span>
      </button>
      {aberto && (
        <Modal titulo="Convite de ativação" aoFechar={() => setAberto(false)}>
          <div className="text-left">
            {dados ? <PainelConvite dados={dados} /> : ocupado ? <p role="status" className="flex items-center gap-2"><LoaderCircle size={18} className="animate-spin" aria-hidden />Carregando</p> : <p>{erro}</p>}
            <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-kraft pt-4">
              <button type="button" disabled={ocupado} className="botao botao-secundario" onClick={() => executar(() => gerarConvite(id), true)}><RefreshCw size={16} aria-hidden />Gerar novo convite</button>
              {dados && <button type="button" disabled={ocupado} className="link text-sm" onClick={revogar}>Revogar este convite</button>}
              {dados && <p className="w-full text-sm text-terra">Gerar um novo cancela o link atual.</p>}
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
