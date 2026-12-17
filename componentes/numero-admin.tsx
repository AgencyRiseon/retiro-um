"use client";

import Link from "next/link";
import { useState } from "react";
import { dataHora, numero4, telefone } from "@/lib/formato";
import type { LinhaNumero } from "@/lib/tipos";
import { BotaoCancelarVenda } from "./cancelar-venda";
import { Modal } from "./modal";

export function LinhaDeNumero({ n, abrir }: { n: LinhaNumero; abrir: boolean }) {
  const [aberto, setAberto] = useState(abrir);
  const vendido = n.status === "vendido";
  const situacao = vendido ? <span className="etiqueta etiqueta-vendido">Vendido</span> : <span className="etiqueta etiqueta-ok">Disponível</span>;
  const campos: [string, React.ReactNode][] = [
    ["Participante responsável", <Link key="p" className="link" href={`/admin/participantes/${n.participante_id}`}>{n.participante}</Link>],
    ["Situação", situacao],
    ...(vendido ? [["Comprador", n.comprador], ["Telefone", telefone(n.telefone!)], ["E-mail", n.email], ["Data da venda", dataHora(n.vendida_em!)]] as [string, React.ReactNode][] : []),
  ];
  return (
    <tr>
      <td className="titulo text-base"><span className="font-titulo">{numero4(n.numero)}</span></td>
      <td data-rotulo="Participante">{n.participante}</td>
      <td data-rotulo="Situação">{situacao}</td>
      <td data-rotulo="Comprador">{n.comprador}</td>
      <td data-rotulo="Data da venda" className="tabular-nums">{n.vendida_em && dataHora(n.vendida_em)}</td>
      <td className="acoes">
        <button type="button" className="botao botao-mini botao-secundario" onClick={() => setAberto(true)}>Abrir</button>
        {aberto && (
          <Modal titulo={`Número ${numero4(n.numero)}`} aoFechar={() => setAberto(false)}>
            <dl className="grid gap-3 text-left text-base">{campos.map(([r, v]) => <div key={r}><dt className="text-sm text-terra">{r}</dt><dd className="break-words font-semibold">{v}</dd></div>)}</dl>
            {n.venda_id && <div className="mt-5 border-t border-kraft pt-4 text-left"><BotaoCancelarVenda id={n.venda_id} numero={n.numero} comprador={n.comprador!} /></div>}
          </Modal>
        )}
      </td>
    </tr>
  );
}
