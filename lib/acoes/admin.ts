"use server";

import { revalidatePath } from "next/cache";
import { linkDoConvite, novoConvite } from "@/lib/convite";
import { numero4 } from "@/lib/formato";
import { falhaDeValidacao, falhaDoBanco, type Resultado } from "@/lib/resultado";
import { exigirAdmin } from "@/lib/sessao";
import { esquemaConfig, esquemaLiberar, esquemaMotivo, esquemaParticipante } from "@/lib/validacao";

const atualizar = () => revalidatePath("/adm", "layout");
const campos = (f: FormData) => Object.fromEntries(f);

export type DadosConvite = { participanteId: string; nome: string; telefone: string; link: string; expiraEm: string };
export type DadosCadastro = DadosConvite & { primeiro: number; ultimo: number };

export async function cadastrarParticipante(_: Resultado<DadosCadastro> | null, form: FormData) {
  return cadastrar(form);
}
/** Cadastra com os dados conferidos pelo administrador e encerra a inscrição. */
export async function aprovarInscricao(id: string, _: Resultado<DadosCadastro> | null, form: FormData) {
  return cadastrar(form, id);
}
async function cadastrar(form: FormData, inscricao?: string): Promise<Resultado<DadosCadastro>> {
  const { supabase } = await exigirAdmin();
  const v = esquemaParticipante.safeParse(campos(form));
  if (!v.success) return falhaDeValidacao(v.error);
  const d = v.data, convite = novoConvite();
  const { data, error } = await supabase.rpc(inscricao ? "admin_aprovar_inscricao" : "admin_cadastrar_participante", {
    ...(inscricao && { p_inscricao_id: inscricao }),
    p_nome: d.nome, p_telefone: d.telefone, p_endereco: d.endereco, p_nome_pai: d.nome_pai, p_nome_mae: d.nome_mae,
    p_data_nascimento: d.data_nascimento, p_convite_id: convite.id, p_token_hash: convite.hash,
  }).single<{ participante_id: string; primeiro_numero: number; ultimo_numero: number; convite_expira_em: string }>();
  if (error) return falhaDoBanco(error);
  atualizar();
  return {
    ok: true,
    mensagem: `${d.nome} recebeu os números ${numero4(data.primeiro_numero)} a ${numero4(data.ultimo_numero)}.`,
    dados: {
      participanteId: data.participante_id, nome: d.nome, telefone: d.telefone, link: convite.link,
      expiraEm: data.convite_expira_em, primeiro: data.primeiro_numero, ultimo: data.ultimo_numero,
    },
  };
}

export async function recusarInscricao(id: string): Promise<Resultado> {
  const { supabase } = await exigirAdmin();
  const { error } = await supabase.rpc("admin_recusar_inscricao", { p_inscricao_id: id });
  if (error) return falhaDoBanco(error);
  atualizar();
  return { ok: true, mensagem: "Inscrição recusada." };
}

export async function editarParticipante(id: string, _: Resultado | null, form: FormData): Promise<Resultado> {
  const { supabase } = await exigirAdmin();
  const v = esquemaParticipante.safeParse(campos(form));
  if (!v.success) return falhaDeValidacao(v.error);
  const d = v.data;
  const { error } = await supabase.rpc("admin_editar_participante", {
    p_id: id, p_nome: d.nome, p_telefone: d.telefone, p_endereco: d.endereco, p_nome_pai: d.nome_pai,
    p_nome_mae: d.nome_mae, p_data_nascimento: d.data_nascimento,
  });
  if (error) return falhaDoBanco(error);
  atualizar();
  return { ok: true, mensagem: "Alterações salvas." };
}

export async function definirBloqueio(id: string, bloquear: boolean): Promise<Resultado> {
  const { supabase } = await exigirAdmin();
  const { error } = await supabase.rpc("admin_definir_bloqueio", { p_id: id, p_bloquear: bloquear });
  if (error) return falhaDoBanco(error);
  atualizar();
  return { ok: true, mensagem: bloquear ? "Participante bloqueado. O acesso foi cortado." : "Participante reativado." };
}

async function dadosDoParticipante(id: string) {
  const { supabase } = await exigirAdmin();
  const { data, error } = await supabase.from("participantes").select("nome, telefone").eq("id", id).maybeSingle<{ nome: string; telefone: string }>();
  return { supabase, participante: data, error };
}

export async function gerarConvite(id: string): Promise<Resultado<DadosConvite>> {
  const { supabase, participante, error: e } = await dadosDoParticipante(id);
  if (e || !participante) return falhaDoBanco(e ?? { message: "PARTICIPANTE_NAO_ENCONTRADO" });
  const convite = novoConvite();
  const { data, error } = await supabase.rpc("admin_gerar_convite", { p_participante_id: id, p_convite_id: convite.id, p_token_hash: convite.hash });
  if (error) return falhaDoBanco(error);
  atualizar();
  return { ok: true, mensagem: "Novo convite gerado. O link anterior deixou de funcionar.",
    dados: { participanteId: id, ...participante, link: convite.link, expiraEm: data as string } };
}

/** Devolve o link do convite em aberto, sem gerar outro. */
export async function obterConvite(id: string): Promise<Resultado<DadosConvite>> {
  const { supabase, participante, error: e } = await dadosDoParticipante(id);
  if (e || !participante) return falhaDoBanco(e ?? { message: "PARTICIPANTE_NAO_ENCONTRADO" });
  const { data, error } = await supabase.from("convites").select("id, token_hash, expira_em")
    .eq("participante_id", id).is("usado_em", null).is("revogado_em", null).gt("expira_em", new Date().toISOString())
    .maybeSingle<{ id: string; token_hash: string; expira_em: string }>();
  if (error) return falhaDoBanco(error);
  const link = data && linkDoConvite(data.id, data.token_hash);
  if (!data || !link) return { ok: false, codigo: "SEM_CONVITE", mensagem: "Não há convite válido para copiar. Gere um novo." };
  return { ok: true, mensagem: "Convite pronto para compartilhar.", dados: { participanteId: id, ...participante, link, expiraEm: data.expira_em } };
}

export async function revogarConvite(id: string): Promise<Resultado> {
  const { supabase } = await exigirAdmin();
  const { error } = await supabase.rpc("admin_revogar_convite", { p_participante_id: id });
  if (error) return falhaDoBanco(error);
  atualizar();
  return { ok: true, mensagem: "Convite revogado. O link não funciona mais." };
}

export async function cancelarVenda(id: string, _: Resultado | null, form: FormData): Promise<Resultado> {
  const { supabase } = await exigirAdmin();
  const v = esquemaMotivo.safeParse(campos(form));
  if (!v.success) return falhaDeValidacao(v.error);
  const { data, error } = await supabase.rpc("admin_cancelar_venda", { p_venda_id: id, p_motivo: v.data.motivo });
  if (error) return falhaDoBanco(error);
  atualizar();
  return { ok: true, mensagem: `Venda cancelada. O número ${numero4(data as number)} voltou a ficar disponível.` };
}

export async function salvarConfiguracoes(_: Resultado | null, form: FormData): Promise<Resultado> {
  const { supabase } = await exigirAdmin();
  const v = esquemaConfig.safeParse(campos(form));
  if (!v.success) return falhaDeValidacao(v.error);
  const { error } = await supabase.rpc("admin_salvar_configuracoes", Object.fromEntries(Object.entries(v.data).map(([k, x]) => [`p_${k}`, x])));
  if (error) return falhaDoBanco(error);
  atualizar();
  revalidatePath("/");
  return { ok: true, mensagem: "Configurações salvas." };
}

export async function liberarCampanha(_: Resultado | null, form: FormData): Promise<Resultado> {
  const { supabase } = await exigirAdmin();
  const v = esquemaLiberar.safeParse(campos(form));
  if (!v.success) return falhaDeValidacao(v.error);
  const { data, error } = await supabase.rpc("admin_liberar_campanha", { p_modalidade: v.data.modalidade, p_autorizacao: v.data.autorizacao });
  if (error) return falhaDoBanco(error);
  revalidatePath("/", "layout");
  return { ok: true, mensagem: `Campanha liberada. Registros de teste encerrados: ${data}.` };
}

export async function pausarCampanha(pausar: boolean): Promise<Resultado> {
  const { supabase } = await exigirAdmin();
  const { error } = await supabase.rpc("admin_pausar_campanha", { p_pausar: pausar });
  if (error) return falhaDoBanco(error);
  revalidatePath("/", "layout");
  return { ok: true, mensagem: pausar ? "Registros de venda pausados." : "Registros de venda retomados." };
}
