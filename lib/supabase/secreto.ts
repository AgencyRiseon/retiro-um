import "server-only";
import { createClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";

/** Ignora o RLS. Usado só na ativação de convite, que acontece antes de existir conta. */
export const clienteSecreto = () =>
  createClient(env.supabaseUrl, env.chaveSecreta, { auth: { persistSession: false, autoRefreshToken: false } });
