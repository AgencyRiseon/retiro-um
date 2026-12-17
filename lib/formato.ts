const FUSO = "America/Sao_Paulo";

export const numero4 = (n: number) => String(n).padStart(4, "0");
export const inteiro = (n: number) => n.toLocaleString("pt-BR");
export const porcento = (n: number) => `${n.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
export const plural = (n: number, um: string, varios: string) => `${inteiro(n)} ${n === 1 ? um : varios}`;
export const soDigitos = (s: string) => s.replace(/\D/g, "");

export function telefone(t: string) {
  const d = soDigitos(t);
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return t;
}
/** Datas puras (aaaa-mm-dd), sem conversão de fuso. */
export const data = (iso: string) => iso.slice(0, 10).split("-").reverse().join("/");
export const dataHora = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { timeZone: FUSO, day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }).replace(",", "");

export const SITUACOES = { ativo: "Ativa", pendente: "Pendente", bloqueado: "Bloqueada" } as const;
export const PROGRESSOS = { sem_vendas: "Sem vendas", em_andamento: "Em andamento", concluido: "Vendeu os 70" } as const;
export type Situacao = keyof typeof SITUACOES;
export type Progresso = keyof typeof PROGRESSOS;

export function linkWhatsApp(tel: string, nome: string, link: string) {
  const texto = `Olá, ${nome.split(" ")[0]}! Este é o seu convite para ativar a conta no RETiro UM: ${link}\n\nO link é só seu. Não compartilhe com outras pessoas.`;
  return `https://wa.me/55${soDigitos(tel)}?text=${encodeURIComponent(texto)}`;
}
