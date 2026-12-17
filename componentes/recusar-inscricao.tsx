"use client";

import { recusarInscricao } from "@/lib/acoes/admin";
import { BotaoConfirmar } from "./modal";

export function RecusarInscricao({ id, nome }: { id: string; nome: string }) {
  return (
    <BotaoConfirmar className="botao-secundario botao-mini" perigo rotulo="Recusar" titulo={`Recusar a inscrição de ${nome}?`}
      explicacao="O pedido sai da lista e nenhum número é reservado. A pessoa pode se inscrever de novo."
      confirmar="Recusar" acao={() => recusarInscricao(id)} />
  );
}
