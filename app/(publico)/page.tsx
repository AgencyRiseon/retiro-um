import { CalendarDays, MapPin, MessageCircle } from "lucide-react";
import Link from "next/link";
import { FaixaModo, Logo } from "@/componentes/basicos";
import { FormEntrar } from "@/componentes/conta";
import { configurado } from "@/lib/env";
import { obterPerfil } from "@/lib/sessao";
import { clienteUsuario } from "@/lib/supabase/servidor";

export const dynamic = "force-dynamic";
/** Usada enquanto o campo de apresentação estiver vazio em Configurações. */
const APRESENTACAO = `Neste Carnaval, vamos deixar a rotina de lado e viver algo extraordinário! Serão três dias em um sítio, longe das distrações, para fortalecer amizades, compartilhar momentos inesquecíveis e, acima de tudo, buscar juntos a presença de Deus.

Teremos cultos, teatro, gincanas, momentos ao redor da fogueira, muita diversão e, no domingo, uma cápsula do tempo para marcar tudo o que viveremos juntos.

Mais do que um retiro, serão dias de comunhão, alegria, fé e experiências que queremos levar para a vida toda. Prepare o coração, porque Deus ainda tem muito para fazer! ❤️‍🔥`;
type Info = { apresentacao: string; data_texto: string; local_texto: string; contato_texto: string; modo: string };

async function lerInfo(): Promise<Info | null> {
  if (!configurado()) return null;
  const { data, error } = await (await clienteUsuario()).rpc("info_publica").maybeSingle<Info>();
  if (error) console.error("[inicio]", error.message);
  return data;
}

export default async function Inicio() {
  const [info, conta] = await Promise.all([lerInfo(), obterPerfil().catch(() => null)]);
  // Página dos participantes: quem está logado como administrador a vê como visitante.
  const perfil = conta?.papel === "participante" ? conta : null;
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
        {perfil
          ? <Link href="/central" className="botao botao-principal">Abrir minha central</Link>
          : <Link href="/inscricao" className="botao botao-principal">Fazer inscrição</Link>}
      </header>

      <main className="pb-12">
        {/* No celular e no tablet a arte vem inteira, acima do acesso. Em telas largas ela é o fundo e desliza 17% para a esquerda, para o acesso não cobrir
            o logo nem as frases; uma cópia espelhada continua o desenho na sobra da direita. */}
        <div className="relative isolate overflow-hidden xl:flex xl:min-h-[50vw] xl:items-center xl:justify-end">
          <picture>
            <source media="(max-width: 639px)" srcSet="/arte/banner-celular.webp" width={1280} height={1008} />
            <img src="/arte/banner.webp" width={1920} height={1080} fetchPriority="high"
              className="h-auto w-full xl:absolute xl:-left-[17%] xl:top-0 xl:-z-10 xl:h-full xl:object-cover"
              alt="Arte do Retiro UM: barraca laranja entre pinheiros, fogueira, girassóis e bordados de acampamento. Em fevereiro." />
          </picture>
          <div aria-hidden className="absolute left-[83%] top-0 -z-10 hidden h-full w-full -scale-x-100 bg-[url(/arte/banner.webp)] bg-cover bg-center xl:block" />
          <div className="px-4 py-6 xl:w-[34%] xl:py-8">
          <section id="entrar" aria-labelledby="acesso" className="selo mx-auto max-w-md xl:max-w-[26rem]"><div className="px-2 py-3 sm:px-4">
            <h2 id="acesso" className="mb-4 text-2xl">{perfil ? `Olá, ${perfil.nome.split(" ")[0]}` : "Acesso dos participantes"}</h2>
            {perfil ? <Link href="/central" className="botao botao-principal w-full">Abrir minha central</Link> : <>
              <FormEntrar area="participante" />
              <p className="mt-3 text-sm text-terra">Primeiro acesso? Use o link de convite que a organização enviou para você.</p>
              <div className="mt-4 border-t border-kraft pt-4">
                <p className="mb-2 font-semibold">Ainda não se inscreveu?</p>
                <Link href="/inscricao" className="botao botao-secundario w-full">Fazer inscrição</Link>
              </div>
            </>}
          </div></section>
          </div>
        </div>

        <section className="mx-auto mt-10 grid max-w-7xl gap-8 px-4 md:grid-cols-[1.5fr_1fr] md:gap-14">
          <div>
            <h1 className="text-3xl font-bold sm:text-4xl">TRÊS DIAS. UMA EXPERIÊNCIA. UM ENCONTRO QUE TRANSFORMA! 🔥</h1>
            <p className="mt-4 max-w-prose whitespace-pre-line text-lg leading-relaxed">
              {info?.apresentacao || APRESENTACAO}
            </p>
          </div>
          <dl className="grid content-start gap-5">
            {itens.map(({ rotulo, valor, Icone }) => (
              <div key={rotulo} className="flex gap-3">
                <Icone size={24} className="mt-0.5 shrink-0 text-brasa" aria-hidden />
                <div><dt className="text-sm">{rotulo}</dt><dd className="text-lg font-semibold">{valor}</dd></div>
              </div>
            ))}
          </dl>
        </section>
      </main>
    </div>
  );
}
