import Link from "next/link";
import { Quadro } from "@/componentes/quadro";

export default function NaoEncontrada() {
  return (
    <Quadro titulo="Página não encontrada">
      <p className="mb-5">O endereço pode estar incompleto ou a página não existe mais.</p>
      <Link href="/" className="botao botao-principal">Voltar ao início</Link>
    </Quadro>
  );
}
