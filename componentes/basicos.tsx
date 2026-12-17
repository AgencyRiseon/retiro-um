import { ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { inteiro, porcento, SITUACOES, type Situacao } from "@/lib/formato";
import type { Parametros } from "@/lib/busca";

export function Logo({ largura = 180, className }: { largura?: number; className?: string }) {
  return <Image src="/arte/logo.webp" alt="RETiro UM" width={largura} height={Math.round(largura * 0.498)} className={className} loading="eager" />;
}

export function Progresso({ valor, rotulo, grosso }: { valor: number; rotulo: string; grosso?: boolean }) {
  return (
    <div role="progressbar" aria-label={rotulo} aria-valuenow={Math.round(valor)} aria-valuemin={0} aria-valuemax={100}
      className={`w-full overflow-hidden rounded-full bg-laranja/20 ${grosso ? "h-4" : "h-2"}`}>
      <div className="h-full rounded-full bg-laranja transition-[width] duration-500" style={{ width: `${valor}%` }} />
    </div>
  );
}

export function EtiquetaSituacao({ situacao }: { situacao: Situacao }) {
  const classe = { ativo: "etiqueta-ok", pendente: "etiqueta-espera", bloqueado: "etiqueta-alerta" }[situacao];
  return <span className={`etiqueta ${classe}`}>{SITUACOES[situacao]}</span>;
}

export function Vazio({ titulo, children }: { titulo: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
      <Image src="/arte/barraca.webp" alt="" width={88} height={83} />
      <p className="font-semibold">{titulo}</p>
      {children && <div className="max-w-sm text-sm text-terra">{children}</div>}
    </div>
  );
}

export function CelulaProgresso({ percentual, nome }: { percentual: number; nome: string }) {
  return (
    <span className="flex items-center gap-2 min-w-0">
      <span className="barra w-14"><Progresso valor={percentual} rotulo={`Progresso de ${nome}`} /></span>
      <span className="tabular-nums">{porcento(percentual)}</span>
    </span>
  );
}

export const POR_PAGINA = 50;

export function Paginacao({ base, params, pagina, total }: { base: string; params: Parametros; pagina: number; total: number }) {
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  const link = (n: number) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (typeof v === "string" && v && k !== "pagina") q.set(k, v);
    if (n > 1) q.set("pagina", String(n));
    return `${base}${q.size ? `?${q}` : ""}`;
  };
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-kraft px-4 py-3 text-sm">
      <span className="text-terra">{inteiro(total)} {total === 1 ? "registro" : "registros"}</span>
      {paginas > 1 && (
        <nav aria-label="Páginas" className="flex items-center gap-2">
          {pagina > 1 && <Link className="botao botao-mini botao-secundario" href={link(pagina - 1)}><ChevronLeft size={16} aria-hidden />Anterior</Link>}
          <span>Página {pagina} de {paginas}</span>
          {pagina < paginas && <Link className="botao botao-mini botao-secundario" href={link(pagina + 1)}>Próxima<ChevronRight size={16} aria-hidden /></Link>}
        </nav>
      )}
    </div>
  );
}

export function FaixaModo({ modo }: { modo: string }) {
  if (modo === "liberada") return null;
  return (
    <p className="bg-marrom px-4 py-2 text-center text-sm font-semibold text-sol">
      {modo === "teste"
        ? "Ambiente de testes. Os registros não valem como venda real."
        : "Registros de venda pausados pela organização."}
    </p>
  );
}
