import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/env";
import { clienteUsuario } from "@/lib/supabase/servidor";

/** Retorno do link padrão do Supabase (?code=...), caso o modelo de e-mail não tenha sido trocado. */
export async function GET(request: NextRequest) {
  const codigo = request.nextUrl.searchParams.get("code");
  if (codigo) {
    const supabase = await clienteUsuario();
    const { error } = await supabase.auth.exchangeCodeForSession(codigo);
    if (error) console.error("[confirmar]", error.code, error.message);
  }
  // Sem sessão, a página de destino explica que o link venceu.
  return NextResponse.redirect(`${env.siteUrl}/redefinir-senha`);
}
