"use client";

import { useState } from "react";
import { liberarCampanha, pausarCampanha, salvarConfiguracoes } from "@/lib/acoes/admin";
import { useAviso } from "./avisos";
import { useEnvio } from "./envio";
import { BotaoEnviar, Campo, ErroGeral } from "./formulario";
import { BotaoConfirmar, Modal } from "./modal";

export type Config = {
  modo: "teste" | "liberada" | "pausada"; modalidade: string | null; autorizacao: string | null; liberada_em: string | null;
  validade_convite_dias: number; apresentacao: string; data_texto: string; local_texto: string; contato_texto: string;
};

export function FormConfig({ c }: { c: Config }) {
  const avisar = useAviso();
  const { estado, erros, enviando, enviar } = useEnvio(salvarConfiguracoes, (r) => r.ok && avisar(true, r.mensagem));
  return (
    <form onSubmit={enviar} noValidate className="grid gap-4">
      <ErroGeral texto={estado && !estado.ok ? estado.mensagem : undefined} />
      <Campo nome="apresentacao" rotulo="Apresentação do retiro" linhas={5} maxLength={2000} defaultValue={c.apresentacao} erro={erros.apresentacao} ajuda="Aparece na página inicial. Em branco, o site usa um texto padrão." />
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo nome="data_texto" rotulo="Quando" defaultValue={c.data_texto} erro={erros.data_texto} />
        <Campo nome="local_texto" rotulo="Onde" defaultValue={c.local_texto} erro={erros.local_texto} ajuda="Em branco, não aparece no site." />
        <Campo nome="contato_texto" rotulo="Contato da organização" defaultValue={c.contato_texto} erro={erros.contato_texto} ajuda="Em branco, não aparece no site." />
        <Campo nome="validade_convite_dias" rotulo="Validade dos convites, em dias" type="number" min={1} max={60} defaultValue={c.validade_convite_dias} erro={erros.validade_convite_dias} ajuda="Vale para os próximos convites." />
      </div>
      <div><BotaoEnviar ocupado={enviando}>Salvar configurações</BotaoEnviar></div>
    </form>
  );
}

export function ModoCampanha({ modo, testes }: { modo: Config["modo"]; testes: number }) {
  const [aberto, setAberto] = useState(false);
  if (modo !== "teste") {
    const pausada = modo === "pausada";
    return <BotaoConfirmar rotulo={pausada ? "Retomar registros" : "Pausar registros"} titulo={pausada ? "Retomar os registros de venda?" : "Pausar os registros de venda?"}
      explicacao={pausada ? "Os participantes voltam a registrar vendas." : "Os participantes continuam consultando a cartela, mas não registram vendas até você retomar."}
      confirmar={pausada ? "Retomar registros" : "Pausar registros"} acao={() => pausarCampanha(!pausada)} />;
  }
  return (
    <>
      <button type="button" className="botao botao-secundario" onClick={() => setAberto(true)}>Liberar campanha</button>
      {aberto && <FormLiberar testes={testes} fechar={() => setAberto(false)} />}
    </>
  );
}

function FormLiberar({ testes, fechar }: { testes: number; fechar: () => void }) {
  const avisar = useAviso();
  const { estado, erros, enviando, enviar } = useEnvio(liberarCampanha, (r) => { if (r.ok) { avisar(true, r.mensagem); fechar(); } });
  return (
    <Modal titulo="Liberar campanha para vendas reais" aoFechar={() => !enviando && fechar()}>
      <form onSubmit={enviar} noValidate className="grid gap-4">
        <p>Esta mudança não pode ser desfeita. {testes > 0 ? `Os ${testes} registros de teste ativos serão cancelados, ficam no histórico, e os números voltam a ficar disponíveis.` : "Não há registros de teste ativos."}</p>
        <ErroGeral texto={estado && !estado.ok ? estado.mensagem : undefined} />
        <Campo nome="modalidade" rotulo="Modalidade da campanha" erro={erros.modalidade} />
        <Campo nome="autorizacao" rotulo="Número ou referência da autorização" erro={erros.autorizacao} />
        <div>
          <label className="flex items-start gap-3"><input type="checkbox" name="confirmo" className="mt-1 size-5 accent-mata" aria-invalid={erros.confirmo ? true : undefined} />
            <span>Confirmo que a modalidade e as autorizações legais aplicáveis foram verificadas.</span></label>
          {erros.confirmo && <p className="mt-1 text-sm font-semibold text-vermelho">{erros.confirmo}</p>}
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className="botao botao-secundario" onClick={fechar} disabled={enviando}>Continuar em testes</button>
          <BotaoEnviar ocupado={enviando} enviando="Liberando">Liberar campanha</BotaoEnviar>
        </div>
      </form>
    </Modal>
  );
}
