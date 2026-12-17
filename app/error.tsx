"use client";

export default function Erro({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto max-w-md px-4 py-20 text-center">
      <h1 className="mb-3">Não foi possível carregar</h1>
      <p className="mb-6">O servidor não respondeu como esperado. Seus dados estão salvos.</p>
      <button className="botao botao-principal" onClick={reset}>Tentar de novo</button>
    </main>
  );
}
