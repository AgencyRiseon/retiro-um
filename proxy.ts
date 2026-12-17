import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { opcoesCookie } from "@/lib/supabase/cookies";

/**
 * Renova a sessão e barra visitantes nas áreas restritas.
 * É a primeira barreira; cada página e ação confere o perfil de novo, e o banco também.
 */
export async function proxy(request: NextRequest) {
  let resposta = NextResponse.next({ request });
  const url = process.env.SUPABASE_URL;
  const chave = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !chave) return irParaEntrar(request, resposta);

  const supabase = createServerClient(url, chave, {
    cookieOptions: opcoesCookie,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (lista, cabecalhos) => {
        for (const { name, value } of lista) request.cookies.set(name, value);
        resposta = NextResponse.next({ request });
        for (const { name, value, options } of lista) resposta.cookies.set(name, value, options);
        for (const [k, v] of Object.entries(cabecalhos ?? {})) resposta.headers.set(k, v);
      },
    },
  });
  const { data } = await supabase.auth.getUser();
  return data.user ? resposta : irParaEntrar(request, resposta);
}

function irParaEntrar(request: NextRequest, resposta: NextResponse) {
  const painel = request.nextUrl.pathname.startsWith("/adm");
  if (request.nextUrl.pathname === "/adm/entrar") return resposta;
  const destino = request.nextUrl.clone();
  destino.pathname = painel ? "/adm/entrar" : "/entrar";
  destino.search = "";
  const r = NextResponse.redirect(destino);
  for (const c of resposta.cookies.getAll()) r.cookies.set(c);
  return r;
}

export const config = { matcher: ["/adm/:path*", "/central/:path*"] };
