import type { Progresso, Situacao } from "./formato";

export type LinhaParticipante = {
  id: string; ordem: number; nome: string; telefone: string; email: string | null; data_nascimento: string;
  situacao: Situacao; criado_em: string; ativado_em: string | null; total: number; vendidos: number;
  disponiveis: number; percentual: number; progresso: Progresso; primeiro: number; ultimo: number;
};
export type LinhaInscricao = {
  id: string; nome: string; telefone: string; endereco: string; nome_pai: string; nome_mae: string; criada_em: string;
};
export type LinhaVenda = {
  id: string; numero: number; participante_id: string; participante: string; comprador_id: string; comprador: string;
  telefone: string; email: string; vendida_em: string; teste: boolean; cancelada_em: string | null;
  motivo_cancelamento: string | null; cancelada_por_nome: string | null; situacao: "ativa" | "cancelada";
};
export type LinhaNumero = {
  numero: number; status: "disponivel" | "vendido"; participante_id: string; participante: string; venda_id: string | null;
  comprador: string | null; telefone: string | null; email: string | null; vendida_em: string | null; teste: boolean | null;
};
export type LinhaComprador = {
  id: string; nome: string; telefone: string; email: string; participante_id: string; participante: string;
  numeros: number[]; ultima_compra: string;
};
