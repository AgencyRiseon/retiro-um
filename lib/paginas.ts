import "server-only";

type Pagina<T> = PromiseLike<{ data: T[] | null; error: { message: string } | null }>;

/** A API devolve no máximo 1000 linhas por vez; aqui buscamos todas. A consulta precisa ter ordem fixa. */
export async function buscarTodas<T>(consulta: (de: number, ate: number) => Pagina<T>): Promise<T[]> {
  const tudo: T[] = [];
  for (let de = 0; ; de += 1000) {
    const { data, error } = await consulta(de, de + 999);
    if (error) throw new Error(error.message);
    tudo.push(...(data ?? []));
    if ((data?.length ?? 0) < 1000) return tudo;
  }
}
