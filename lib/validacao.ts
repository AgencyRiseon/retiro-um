import { z } from "zod";
import { soDigitos } from "./formato";

const texto = (rotulo: string, min = 3, max = 150) =>
  z.string().trim().min(min, `Informe ${rotulo}.`).max(max, `Use no máximo ${max} caracteres.`);

const telefone = z.string().transform(soDigitos)
  .transform((d) => (d.length >= 12 && d.startsWith("55") ? d.slice(2) : d))
  .refine((d) => /^[1-9][0-9](9[0-9]{8}|[2-8][0-9]{7})$/.test(d), "Informe o telefone com DDD, como (11) 98765-4321.");

const email = z.string().trim().toLowerCase().max(254).pipe(z.email("Informe um e-mail válido, como nome@exemplo.com."));
const senha = z.string().min(8, "A senha precisa ter pelo menos 8 caracteres.").max(72, "A senha pode ter no máximo 72 caracteres.");
const nomeCompleto = (rotulo: string) =>
  texto(rotulo).refine((v) => v.split(/\s+/).length >= 2, "Informe nome e sobrenome.");

const nascimento = z.iso.date("Informe a data de nascimento.").refine((d) => {
  const hoje = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
  return d >= "1900-01-01" && d < hoje;
}, "Confira a data de nascimento.");

export const esquemaParticipante = z.object({
  nome: nomeCompleto("o nome completo"),
  telefone,
  endereco: texto("o endereço completo", 5, 300),
  nome_pai: texto("o nome do pai"),
  nome_mae: texto("o nome da mãe"),
  data_nascimento: nascimento,
});
/** A data de nascimento é completada pelo administrador na aprovação. */
export const esquemaInscricao = esquemaParticipante.omit({ data_nascimento: true });
export const esquemaComprador = z.object({ nome: nomeCompleto("o nome completo"), telefone, email });
export const esquemaEntrar = z.object({ email, senha: z.string().min(1, "Informe a senha.") });
export const esquemaEmail = z.object({ email });

const comConfirmacao = <T extends z.ZodRawShape>(forma: T) =>
  z.object({ ...forma, senha, confirmacao: z.string() })
    .refine((d) => (d as { senha: string; confirmacao: string }).senha === (d as { confirmacao: string }).confirmacao, {
      path: ["confirmacao"], message: "As senhas não são iguais.",
    });
export const esquemaAtivar = comConfirmacao({ email });
export const esquemaNovaSenha = comConfirmacao({});

export const esquemaMotivo = z.object({ motivo: texto("o motivo, com pelo menos 5 letras", 5, 500) });
export const esquemaLiberar = z.object({
  modalidade: texto("a modalidade"),
  autorizacao: texto("o número ou a referência da autorização"),
  confirmo: z.literal("on", "Confirme que a autorização foi verificada."),
});
export const esquemaConfig = z.object({
  apresentacao: z.string().trim().max(2000, "Use no máximo 2000 caracteres."),
  data_texto: z.string().trim().max(120, "Use no máximo 120 caracteres."),
  local_texto: z.string().trim().max(200, "Use no máximo 200 caracteres."),
  contato_texto: z.string().trim().max(200, "Use no máximo 200 caracteres."),
  validade_convite_dias: z.coerce.number("Informe um número de dias.").int("Informe um número inteiro.").min(1, "Use de 1 a 60 dias.").max(60, "Use de 1 a 60 dias."),
});
