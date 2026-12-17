"use client";

import { useState } from "react";
import { cancelarVenda } from "@/lib/acoes/admin";
import { numero4 } from "@/lib/formato";
import { useAviso } from "./avisos";
import { useEnvio } from "./envio";
import { BotaoEnviar, Campo, ErroGeral } from "./formulario";
import { Modal } from "./modal";

type Props = { id: string; numero: number; comprador: string };

export function BotaoCancelarVenda(p: Props) {
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <button type="button" className="botao botao-mini botao-secundario" onClick={() => setAberto(true)}>Cancelar venda</button>
      {aberto && <Formulario {...p} fechar={() => setAberto(false)} />}
    </>
  );
}

function Formulario({ id, numero, comprador, fechar }: Props & { fechar: () => void }) {
  const avisar = useAviso();
  const { estado, erros, enviando, enviar } = useEnvio(cancelarVenda.bind(null, id), (r) => {
    if (r.ok) { avisar(true, r.mensagem); fechar(); }
  });
  return (
    <Modal titulo={`Cancelar a venda do número ${numero4(numero)}?`} aoFechar={() => !enviando && fechar()}>
      <form onSubmit={enviar} noValidate className="grid gap-4 text-left">
        <p>O número volta a ficar disponível. A venda para {comprador} continua no histórico, com seu nome, a data e o motivo.</p>
        <ErroGeral texto={estado && !estado.ok ? estado.mensagem : undefined} />
        <Campo nome="motivo" rotulo="Motivo do cancelamento" linhas={3} maxLength={500} erro={erros.motivo} />
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className="botao botao-secundario" onClick={fechar} disabled={enviando}>Manter venda</button>
          <BotaoEnviar ocupado={enviando} enviando="Cancelando" className="botao-perigo">Cancelar venda</BotaoEnviar>
        </div>
      </form>
    </Modal>
  );
}
