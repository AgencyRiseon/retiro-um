import type { z } from "zod";

export type Resultado<T = undefined> =
  | { ok: true; mensagem: string; dados?: T }
  | { ok: false; mensagem: string; erros?: Record<string, string>; codigo?: string };

const MENSAGENS: Record<string, string> = {
  SEM_PERMISSAO: "Você não tem permissão para fazer isso. Entre novamente.",
  NUMERO_NAO_PERTENCE: "Este número não faz parte da sua cartela.",
  NUMERO_JA_VENDIDO: "Este número já foi vendido. Escolha outro.",
  CAMPANHA_PAUSADA: "Os registros de venda estão pausados pela organização.",
  PARTICIPANTE_NAO_ENCONTRADO: "Participante não encontrado.",
  PARTICIPANTE_BLOQUEADO: "Reative o participante antes de gerar um convite.",
  CONTA_JA_ATIVADA: "Esta conta já foi ativada. Use o e-mail e a senha para entrar.",
  SITUACAO_JA_APLICADA: "Essa mudança já tinha sido feita. Atualize a página.",
  SEM_CONVITE_ABERTO: "Não há convite em aberto para revogar.",
  VENDA_NAO_ENCONTRADA: "Venda não encontrada.",
  VENDA_JA_CANCELADA: "Esta venda já foi cancelada.",
  MOTIVO_OBRIGATORIO: "Informe o motivo do cancelamento.",
  AUTORIZACAO_OBRIGATORIA: "Informe a modalidade e a autorização verificadas.",
  CAMPANHA_JA_LIBERADA: "A campanha já foi liberada.",
  DATA_INVALIDA: "Confira a data de nascimento.",
  CONVITE_INVALIDO: "Convite não encontrado. Peça um novo à organização.",
  CONVITE_USADO: "Este convite já foi utilizado. Entre com seu e-mail e senha.",
  CONVITE_REVOGADO: "Este convite foi cancelado. Peça um novo à organização.",
  CONVITE_EXPIRADO: "Este convite venceu. Peça um novo à organização.",
  INSCRICAO_NAO_PENDENTE: "Esta inscrição já foi aprovada ou recusada. Atualize a página.",
  INSCRICOES_LIMITE: "Recebemos muitas inscrições agora. Tente de novo mais tarde.",
  participantes_sem_repeticao: "Já existe um participante com este nome, telefone e data de nascimento.",
  vendas_uma_ativa_por_numero: "Este número já foi vendido. Escolha outro.",
};

/** Converte o erro do banco em mensagem clara; o detalhe técnico fica só no log do servidor. */
export function falhaDoBanco(erro: { message: string; code?: string }): Resultado<never> {
  const codigo = Object.keys(MENSAGENS).find((k) => erro.message.includes(k));
  if (codigo) return { ok: false, codigo, mensagem: MENSAGENS[codigo] };
  console.error("[banco]", erro.code, erro.message);
  return { ok: false, mensagem: "Não foi possível concluir. Verifique a conexão e tente de novo." };
}

export function falhaDeValidacao(erro: z.ZodError): Resultado<never> {
  const erros: Record<string, string> = {};
  for (const i of erro.issues) erros[String(i.path[0])] ??= i.message;
  return { ok: false, mensagem: "Confira os campos destacados.", erros };
}
