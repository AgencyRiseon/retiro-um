"use client";

import Link from "next/link";
import { ativarConta, entrar, pedirNovaSenha, salvarNovaSenha, type Area } from "@/lib/acoes/conta";
import { useEnvio } from "./envio";
import { BotaoEnviar, Campo, ErroGeral } from "./formulario";

const falha = (e: { ok: boolean; mensagem: string } | null) => (e && !e.ok ? e.mensagem : undefined);

/** Cada área tem a sua entrada: a conta de uma não entra pela outra. */
export function FormEntrar({ area }: { area: Area }) {
  const { estado, erros, enviando, enviar } = useEnvio(entrar.bind(null, area));
  return (
    <form onSubmit={enviar} noValidate className="grid gap-4">
      <ErroGeral texto={falha(estado)} />
      <Campo nome="email" rotulo="E-mail" type="email" autoComplete="username" inputMode="email" erro={erros.email} />
      <Campo nome="senha" rotulo="Senha" type="password" autoComplete="current-password" erro={erros.senha} />
      <BotaoEnviar ocupado={enviando} enviando="Entrando">Entrar</BotaoEnviar>
      <p className="text-sm"><Link className="link" href={area === "admin" ? "/recuperar-senha?area=adm" : "/recuperar-senha"}>Esqueci minha senha</Link></p>
    </form>
  );
}

export function FormAtivar({ token, nome }: { token: string; nome: string }) {
  const { estado, erros, enviando, enviar } = useEnvio(ativarConta.bind(null, token));
  return (
    <form onSubmit={enviar} noValidate className="grid gap-4">
      <div>
        <p className="rotulo">Participante</p>
        <p className="rounded-md bg-folha px-3 py-2.5 font-semibold">{nome}</p>
        <p className="mt-1 text-sm text-terra">Não é você? Não continue e avise a organização.</p>
      </div>
      <ErroGeral texto={falha(estado)} />
      <Campo nome="email" rotulo="E-mail" type="email" autoComplete="username" inputMode="email" erro={erros.email}
        ajuda="Confira bem: é por ele que você entra e recupera a senha." />
      <Campo nome="senha" rotulo="Crie uma senha" type="password" autoComplete="new-password" erro={erros.senha} ajuda="Pelo menos 8 caracteres." />
      <Campo nome="confirmacao" rotulo="Repita a senha" type="password" autoComplete="new-password" erro={erros.confirmacao} />
      <BotaoEnviar ocupado={enviando} enviando="Ativando">Ativar minha conta</BotaoEnviar>
    </form>
  );
}

export function FormRecuperar() {
  const { estado, erros, enviando, enviar } = useEnvio(pedirNovaSenha);
  if (estado?.ok) return <p role="status" className="rounded-md bg-folha px-4 py-3 font-semibold text-mata">{estado.mensagem}</p>;
  return (
    <form onSubmit={enviar} noValidate className="grid gap-4">
      <ErroGeral texto={falha(estado)} />
      <Campo nome="email" rotulo="E-mail da sua conta" type="email" autoComplete="username" inputMode="email" erro={erros.email} />
      <BotaoEnviar ocupado={enviando} enviando="Enviando">Enviar link</BotaoEnviar>
    </form>
  );
}

export function FormNovaSenha({ tokenHash }: { tokenHash: string }) {
  const { estado, erros, enviando, enviar } = useEnvio(salvarNovaSenha.bind(null, tokenHash));
  const vencido = estado && !estado.ok && estado.codigo === "LINK";
  return (
    <form onSubmit={enviar} noValidate className="grid gap-4">
      <ErroGeral texto={falha(estado)} />
      {vencido ? <Link href="/recuperar-senha" className="botao botao-principal">Pedir outro link</Link> : <>
        <Campo nome="senha" rotulo="Nova senha" type="password" autoComplete="new-password" erro={erros.senha} ajuda="Pelo menos 8 caracteres." />
        <Campo nome="confirmacao" rotulo="Repita a nova senha" type="password" autoComplete="new-password" erro={erros.confirmacao} />
        <BotaoEnviar ocupado={enviando}>Salvar nova senha</BotaoEnviar>
      </>}
    </form>
  );
}
