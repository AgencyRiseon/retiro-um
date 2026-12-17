import type { Metadata } from "next";
import { Quadro } from "@/componentes/quadro";
import { sair } from "@/lib/acoes/conta";

export const metadata: Metadata = { title: "Acesso bloqueado" };
export default function Pagina() {
  return (
    <Quadro titulo="Acesso bloqueado">
      <p className="mb-5">Seu acesso está suspenso. Fale com a organização do retiro para entender o motivo e reativar.</p>
      <form action={sair}><button className="botao botao-principal">Sair da conta</button></form>
    </Quadro>
  );
}
