"use client";

import Link from "next/link";
import { enviarInscricao } from "@/lib/acoes/inscricao";
import { useEnvio } from "./envio";
import { BotaoEnviar, Campo, ErroGeral } from "./formulario";

export function FormInscricao() {
  const { estado, erros, enviando, enviar } = useEnvio(enviarInscricao);
  if (estado?.ok) {
    return (
      <div role="status">
        <p className="rounded-md bg-folha px-4 py-3 font-semibold text-mata">Inscrição enviada!</p>
        <p className="my-4">A organização vai conferir seus dados e enviar o convite para você ativar a conta.</p>
        <Link href="/" className="botao botao-principal w-full">Voltar ao início</Link>
      </div>
    );
  }
  return (
    <form onSubmit={enviar} noValidate className="grid gap-4">
      <ErroGeral texto={estado && !estado.ok ? estado.mensagem : undefined} />
      <Campo nome="nome" rotulo="Nome completo" autoComplete="name" autoCapitalize="words" erro={erros.nome} />
      <Campo nome="telefone" rotulo="Telefone com DDD" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="(11) 98765-4321" erro={erros.telefone} />
      <Campo nome="endereco" rotulo="Endereço completo" autoComplete="street-address" placeholder="Rua, número, bairro e cidade" erro={erros.endereco} />
      <Campo nome="nome_pai" rotulo="Nome do pai" autoComplete="off" autoCapitalize="words" erro={erros.nome_pai} />
      <Campo nome="nome_mae" rotulo="Nome da mãe" autoComplete="off" autoCapitalize="words" erro={erros.nome_mae} />
      <div hidden><label>Não preencha<input name="site" tabIndex={-1} autoComplete="off" /></label></div>
      <BotaoEnviar ocupado={enviando} enviando="Enviando">Enviar inscrição</BotaoEnviar>
    </form>
  );
}
