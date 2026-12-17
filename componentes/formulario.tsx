"use client";

import { CircleAlert, LoaderCircle } from "lucide-react";
import { useId } from "react";
import { telefone as formatarTelefone, soDigitos } from "@/lib/formato";

type Props = Omit<React.InputHTMLAttributes<HTMLInputElement>, "name"> & {
  nome: string; rotulo: string; ajuda?: string; erro?: string; linhas?: number;
};

export function Campo({ nome, rotulo, ajuda, erro, linhas, className, ...p }: Props) {
  const id = useId();
  const comum = {
    id, name: nome, className: "campo", "aria-invalid": erro ? true : undefined,
    "aria-describedby": erro || ajuda ? `${id}-d` : undefined,
  };
  const aoDigitar = p.type === "tel"
    ? (e: React.FormEvent<HTMLInputElement>) => {
        const c = e.currentTarget;
        // Só formata com o cursor no fim, para não atrapalhar correções no meio.
        if (c.selectionStart === c.value.length) {
          let d = soDigitos(c.value);
          if (d.length > 11 && d.startsWith("55")) d = d.slice(2);
          if (d.length === 10 || d.length === 11) c.value = formatarTelefone(d);
        }
      }
    : undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="rotulo">{rotulo}</label>
      {linhas
        ? <textarea {...comum} rows={linhas} defaultValue={p.defaultValue} maxLength={p.maxLength} required={p.required} placeholder={p.placeholder} />
        : <input {...comum} {...p} onInput={aoDigitar} />}
      {erro
        ? <p id={`${id}-d`} className="mt-1 text-sm font-semibold text-vermelho">{erro}</p>
        : ajuda && <p id={`${id}-d`} className="mt-1 text-sm text-terra">{ajuda}</p>}
    </div>
  );
}

export function BotaoEnviar({ children, ocupado, className = "botao-principal", enviando = "Salvando" }: { children: React.ReactNode; ocupado: boolean; className?: string; enviando?: string }) {
  return (
    <button type="submit" disabled={ocupado} className={`botao ${className}`}>
      {ocupado ? <><LoaderCircle size={18} className="animate-spin" aria-hidden />{enviando}</> : children}
    </button>
  );
}

export function ErroGeral({ texto }: { texto?: string }) {
  if (!texto) return null;
  return (
    <p role="alert" className="flex gap-2 rounded-md bg-vermelho/10 px-3 py-2 text-sm font-semibold text-vermelho">
      <CircleAlert size={18} className="shrink-0" aria-hidden />{texto}
    </p>
  );
}
