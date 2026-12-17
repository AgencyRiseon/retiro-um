import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { buscarTodas } from "./paginas";

/** Opções do filtro "Participante". */
export async function opcoesParticipantes(supabase: SupabaseClient): Promise<[string, string][]> {
  const l = await buscarTodas<{ id: string; nome: string }>((a, b) => supabase.from("participantes").select("id, nome").order("nome").order("id").range(a, b));
  return l.map((p) => [p.id, p.nome]);
}
