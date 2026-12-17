"use client";

import { Check } from "lucide-react";
import { useCallback, useState } from "react";
import { registrarVenda } from "@/lib/acoes/participante";
import { dataHora, numero4, telefone } from "@/lib/formato";
import { useAviso } from "./avisos";
import { useEnvio } from "./envio";
import { BotaoEnviar, Campo, ErroGeral } from "./formulario";
import { Modal } from "./modal";

export type NumeroCartela = {
  numero: number; status: "disponivel" | "vendido";
  comprador: string | null; telefone: string | null; email: string | null; vendida_em: string | null;
};
type Comprador = { nome: string; telefone: string; email: string };
const FILTROS = [["todos", "Todos"], ["disponivel", "Disponíveis"], ["vendido", "Vendidos"]] as const;

export function Cartela({ numeros, pausada }: { numeros: NumeroCartela[]; pausada: boolean }) {
  const [filtro, setFiltro] = useState<(typeof FILTROS)[number][0]>("todos");
  const [aberto, setAberto] = useState<number | null>(null);
  const [recente, setRecente] = useState<number | null>(null);
  const visiveis = numeros.filter((n) => filtro === "todos" || n.status === filtro);
  const atual = numeros.find((n) => n.numero === aberto);
  const ultimo = numeros.filter((n) => n.vendida_em).sort((a, b) => b.vendida_em!.localeCompare(a.vendida_em!))[0];
  const fechar = useCallback(() => setAberto(null), []);

  return (
    <section aria-labelledby="cartela">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 id="cartela" className="text-xl">Sua cartela</h2>
        <div role="group" aria-label="Mostrar" className="flex overflow-hidden rounded-md border border-terra/60 bg-papel">
          {FILTROS.map(([v, r]) => (
            <button key={v} type="button" aria-pressed={filtro === v} onClick={() => setFiltro(v)}
              className={`min-h-11 px-3 text-sm font-semibold ${filtro === v ? "bg-marrom text-white" : ""}`}>{r}</button>
          ))}
        </div>
      </div>
      {pausada && <p className="mb-3 rounded-md bg-sol/60 px-3 py-2 text-sm font-semibold">Os registros estão pausados. Você pode consultar seus números, mas não vender agora.</p>}
      {visiveis.length === 0 && <p className="painel px-4 py-8 text-center">{filtro === "vendido" ? "Nenhum número vendido ainda." : "Todos os seus números foram vendidos."}</p>}
      <ul className="cartela">
        {visiveis.map((n) => {
          const livre = n.status === "disponivel";
          return (
            <li key={n.numero}>
              <button type="button" onClick={() => setAberto(n.numero)}
                aria-label={`Número ${numero4(n.numero)}, ${livre ? "disponível" : `vendido para ${n.comprador}`}`}
                className={`bilhete w-full ${livre ? "bilhete-livre" : "bilhete-vendido"} ${recente === n.numero && !livre ? "bilhete-novo" : ""}`}>
                {numero4(n.numero)}
                {!livre && <small><Check size={10} strokeWidth={4} className="mr-0.5 inline" aria-hidden />{n.comprador?.split(" ")[0]}</small>}
              </button>
            </li>
          );
        })}
      </ul>
      {atual && (atual.status === "vendido"
        ? <Modal titulo={`Número ${numero4(atual.numero)}`} aoFechar={fechar}><Vendido n={atual} /></Modal>
        : pausada
          ? <Modal titulo={`Número ${numero4(atual.numero)}`} aoFechar={fechar}><p>Disponível. Os registros de venda estão pausados pela organização.</p></Modal>
          : <FormVenda numero={atual.numero} aoFechar={fechar} aoVender={() => { setRecente(atual.numero); fechar(); }}
              ultimo={ultimo ? { nome: ultimo.comprador!, telefone: ultimo.telefone!, email: ultimo.email! } : null} />)}
    </section>
  );
}

function Vendido({ n }: { n: NumeroCartela }) {
  return (
    <dl className="grid gap-3">
      <div><dt className="text-sm text-terra">Comprador</dt><dd className="text-lg font-semibold">{n.comprador}</dd></div>
      <div><dt className="text-sm text-terra">Telefone</dt><dd><a className="link" href={`tel:+55${n.telefone}`}>{telefone(n.telefone!)}</a></dd></div>
      <div><dt className="text-sm text-terra">E-mail</dt><dd><a className="link break-all" href={`mailto:${n.email}`}>{n.email}</a></dd></div>
      <div><dt className="text-sm text-terra">Data da venda</dt><dd>{dataHora(n.vendida_em!)}</dd></div>
      <p className="border-t border-kraft pt-3 text-sm text-terra">Algo errado? Só a organização pode cancelar uma venda.</p>
    </dl>
  );
}

function FormVenda({ numero, ultimo, aoFechar, aoVender }: { numero: number; ultimo: Comprador | null; aoFechar: () => void; aoVender: () => void }) {
  const avisar = useAviso();
  const [preenchido, setPreenchido] = useState<Comprador | null>(null);
  const { estado, erros, enviando, enviar } = useEnvio(registrarVenda.bind(null, numero), (r) => {
    if (r.ok) { avisar(true, r.mensagem); aoVender(); }
  });
  return (
    <Modal titulo={`Vender o número ${numero4(numero)}`} aoFechar={aoFechar}>
      {ultimo && !preenchido && (
        <button type="button" className="botao botao-secundario mb-4 w-full" onClick={() => setPreenchido(ultimo)}>
          <span className="truncate">Repetir {ultimo.nome}</span>
        </button>
      )}
      <form key={preenchido ? "repetido" : "novo"} onSubmit={enviar} noValidate className="grid gap-4">
        <ErroGeral texto={estado && !estado.ok ? estado.mensagem : undefined} />
        <Campo nome="nome" rotulo="Nome completo do comprador" autoComplete="off" autoCapitalize="words" erro={erros.nome} defaultValue={preenchido?.nome} />
        <Campo nome="telefone" rotulo="Telefone" type="tel" inputMode="tel" autoComplete="off" placeholder="(11) 98765-4321" erro={erros.telefone} defaultValue={preenchido && telefone(preenchido.telefone) || undefined} />
        <Campo nome="email" rotulo="E-mail" type="email" inputMode="email" autoComplete="off" erro={erros.email} defaultValue={preenchido?.email} />
        <BotaoEnviar ocupado={enviando} enviando="Registrando">Registrar venda</BotaoEnviar>
      </form>
    </Modal>
  );
}
