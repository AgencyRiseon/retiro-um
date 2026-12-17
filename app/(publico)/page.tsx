import { CalendarDays, MapPin, MessageCircle } from "lucide-react";
import Link from "next/link";
import { FaixaModo, Logo } from "@/componentes/basicos";
import { FormEntrar } from "@/componentes/conta";
import { configurado } from "@/lib/env";
import { obterPerfil } from "@/lib/sessao";
import { clienteUsuario } from "@/lib/supabase/servidor";

export const dynamic = "force-dynamic";
type Info = { apresentacao: string; data_texto: string; local_texto: string; contato_texto: string; modo: string };

async function lerInfo(): Promise<Info | null> {
  if (!configurado()) return null;
  const { data, error } = await (await clienteUsuario()).rpc("info_publica").maybeSingle<Info>();
  if (error) console.error("[inicio]", error.message);
  return data;
}

export default async function Inicio() {
  const [info, perfil] = await Promise.all([lerInfo(), obterPerfil().catch(() => null)]);
  const destino = perfil ? (perfil.papel === "admin" ? "/admin" : "/central") : "#entrar";
  const itens = [
    { rotulo: "Quando", valor: info?.data_texto || "Em fevereiro", Icone: CalendarDays },
    { rotulo: "Onde", valor: info?.local_texto, Icone: MapPin },
    { rotulo: "Fale com a organização", valor: info?.contato_texto, Icone: MessageCircle },
  ].filter((i) => i.valor);

  return (
    <div className="bg-sol min-h-dvh">
      {info && <FaixaModo modo={info.modo} />}
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
        <Logo largura={120} />
        <Link href={destino} className="botao botao-principal">{perfil ? "Abrir meu painel" : "Acessar minha central"}</Link>
      </header>

      <picture>
        <source media="(max-width: 639px)" srcSet="/arte/banner-celular.webp" width={1280} height={1008} />
        <img src="/arte/banner.webp" width={1920} height={1080} fetchPriority="high" className="w-full h-auto"
          alt="Arte do Retiro UM: barraca laranja entre pinheiros, fogueira, girassóis e bordados de acampamento. Em fevereiro." />
      </picture>

      <main className="mx-auto grid max-w-6xl gap-10 px-4 py-10 md:grid-cols-[1fr_26rem] md:gap-14 md:py-16">
        <section>
          <h1 className="text-3xl sm:text-4xl">Barraca, fogueira e um só encontro</h1>
          <p className="mt-4 max-w-prose whitespace-pre-line text-lg leading-relaxed">
            {info?.apresentacao || "O RETiro UM acontece em fevereiro. Cada participante cadastrado pela organização recebe uma cartela com 70 números e acompanha por aqui o seu progresso."}
          </p>
          <dl className="mt-8 grid gap-5">
            {itens.map(({ rotulo, valor, Icone }) => (
              <div key={rotulo} className="flex gap-3">
                <Icone size={24} className="mt-0.5 shrink-0 text-brasa" aria-hidden />
                <div><dt className="text-sm">{rotulo}</dt><dd className="text-lg font-semibold">{valor}</dd></div>
              </div>
            ))}
          </dl>
        </section>
        <section id="entrar" className="selo scroll-mt-4 self-start"><div className="px-2 py-3 sm:px-4">
          <h2 className="mb-4 text-2xl">{perfil ? `Olá, ${perfil.nome.split(" ")[0]}` : "Já sou participante"}</h2>
          {perfil ? <Link href={destino} className="botao botao-principal w-full">Abrir meu painel</Link> : <>
            <FormEntrar />
            <p className="mt-4 border-t border-kraft pt-4 text-sm text-terra">Primeiro acesso? Use o link de convite que a organização enviou para você.</p>
          </>}
        </div></section>
      </main>
    </div>
  );
}
