"use client";

import { useCallback, useState } from "react";
import type { Resultado } from "@/lib/resultado";

/**
 * Envia um formulário a uma ação do servidor sem apagar o que foi digitado quando há erro
 * (o React limpa formulários com action={...} ao terminar; aqui só limpamos no sucesso).
 */
export function useEnvio<T>(acao: (anterior: null, form: FormData) => Promise<Resultado<T>>, aoConcluir?: (r: Resultado<T>) => void) {
  const [estado, setEstado] = useState<Resultado<T> | null>(null);
  const [enviando, setEnviando] = useState(false);
  const enviar = useCallback(async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (enviando) return;
    const form = e.currentTarget;
    setEnviando(true);
    let r: Resultado<T> | undefined;
    try {
      r = await acao(null, new FormData(form));
    } catch (erro) {
      // redirect() do servidor: o Next já está navegando. Mantém o botão ocupado até trocar de página.
      if (erro && typeof erro === "object" && "digest" in erro && String(erro.digest).startsWith("NEXT_REDIRECT")) return;
      // Com digest, o servidor respondeu e falhou; sem ele, o pedido nem chegou.
      const doServidor = Boolean(erro && typeof erro === "object" && "digest" in erro);
      r = { ok: false, mensagem: doServidor
        ? "Ocorreu um erro no sistema. Atualize a página e confira antes de tentar de novo."
        : "Sem conexão com o servidor. Confira a internet e tente de novo." };
    }
    if (!r) return;
    setEnviando(false);
    setEstado(r);
    aoConcluir?.(r);
    if (!r.ok && r.erros) requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
  }, [acao, aoConcluir, enviando]);
  const erros = estado && !estado.ok ? estado.erros ?? {} : {};
  return { estado, erros, enviando, enviar, limpar: () => setEstado(null) };
}
