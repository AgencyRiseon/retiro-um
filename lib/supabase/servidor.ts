import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { env } from "@/lib/env";
import { opcoesCookie } from "./cookies";

/** Cliente com a sessão do usuário. Tudo o que ele lê passa pelo RLS. */
export async function clienteUsuario() {
  const loja = await cookies();
  return createServerClient(env.supabaseUrl, env.chavePublica, {
    cookieOptions: opcoesCookie,
    cookies: {
      getAll: () => loja.getAll(),
      setAll: (lista) => {
        try {
          for (const { name, value, options } of lista) loja.set(name, value, options);
        } catch {
          // Componentes de servidor não gravam cookies; o proxy renova a sessão.
        }
      },
    },
  });
}
