"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { cadastrarParticipante, editarParticipante, type DadosCadastro } from "@/lib/acoes/admin";
import { numero4, telefone } from "@/lib/formato";
import { useAviso } from "./avisos";
import { PainelConvite } from "./convite";
import { useEnvio } from "./envio";
import { BotaoEnviar, Campo, ErroGeral } from "./formulario";

export type DadosFicha = { nome: string; telefone: string; endereco: string; nome_pai: string; nome_mae: string; data_nascimento: string };

function Campos({ erros, d }: { erros: Record<string, string>; d?: DadosFicha }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Campo className="sm:col-span-2" nome="nome" rotulo="Nome completo" autoComplete="off" autoCapitalize="words" erro={erros.nome} defaultValue={d?.nome} />
      <Campo nome="telefone" rotulo="Telefone" type="tel" inputMode="tel" autoComplete="off" placeholder="(11) 98765-4321" erro={erros.telefone} defaultValue={d && telefone(d.telefone)} />
      <Campo nome="data_nascimento" rotulo="Data de nascimento" type="date" min="1900-01-01" erro={erros.data_nascimento} defaultValue={d?.data_nascimento} />
      <Campo className="sm:col-span-2" nome="endereco" rotulo="Endereço completo" autoComplete="off" placeholder="Rua, número, bairro, cidade e CEP" erro={erros.endereco} defaultValue={d?.endereco} />
      <Campo nome="nome_pai" rotulo="Nome do pai" autoComplete="off" autoCapitalize="words" erro={erros.nome_pai} defaultValue={d?.nome_pai} />
      <Campo nome="nome_mae" rotulo="Nome da mãe" autoComplete="off" autoCapitalize="words" erro={erros.nome_mae} defaultValue={d?.nome_mae} />
    </div>
  );
}

export function FormCadastro() {
  const { estado, erros, enviando, enviar, limpar } = useEnvio<DadosCadastro>(cadastrarParticipante);
  if (estado?.ok && estado.dados) {
    const d = estado.dados;
    return (
      <div className="painel max-w-2xl p-5">
        <h2 className="text-xl">Participante cadastrado</h2>
        <p className="mb-5 mt-1">{d.nome} recebeu os números <b>{numero4(d.primeiro)}</b> a <b>{numero4(d.ultimo)}</b>.</p>
        <PainelConvite dados={d} />
        <div className="mt-5 flex flex-wrap gap-2 border-t border-kraft pt-4">
          <button type="button" className="botao botao-secundario" onClick={limpar}>Cadastrar outro</button>
          <Link href={`/admin/participantes/${d.participanteId}`} className="botao botao-secundario">Ver participante</Link>
        </div>
      </div>
    );
  }
  return (
    <form onSubmit={enviar} noValidate className="painel grid max-w-2xl gap-5 p-5">
      <ErroGeral texto={estado && !estado.ok ? estado.mensagem : undefined} />
      <Campos erros={erros} />
      <p className="text-sm text-terra">Ao cadastrar, o sistema reserva os próximos 70 números e cria o convite de ativação.</p>
      <div><BotaoEnviar ocupado={enviando} enviando="Cadastrando">Cadastrar participante</BotaoEnviar></div>
    </form>
  );
}

export function FormEdicao({ id, dados }: { id: string; dados: DadosFicha }) {
  const avisar = useAviso();
  const router = useRouter();
  const { estado, erros, enviando, enviar } = useEnvio(editarParticipante.bind(null, id), (r) => {
    if (r.ok) { avisar(true, r.mensagem); router.push(`/admin/participantes/${id}`); }
  });
  return (
    <form onSubmit={enviar} noValidate className="painel grid max-w-2xl gap-5 p-5">
      <ErroGeral texto={estado && !estado.ok ? estado.mensagem : undefined} />
      <Campos erros={erros} d={dados} />
      <div className="flex gap-2">
        <BotaoEnviar ocupado={enviando}>Salvar alterações</BotaoEnviar>
        <Link href={`/admin/participantes/${id}`} className="botao botao-secundario">Voltar sem salvar</Link>
      </div>
    </form>
  );
}
