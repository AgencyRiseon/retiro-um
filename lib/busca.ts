/** Prepara o texto digitado para "ilike": sem acento, com curingas escapados e telefone só com dígitos. */
export function termoBusca(q: string): string | null {
  let t = q.trim().slice(0, 100);
  if (!t) return null;
  t = /^[\d\s()+.-]+$/.test(t) ? t.replace(/\D/g, "") : t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  return t ? `%${t.replace(/[\\%_]/g, "\\$&")}%` : null;
}

export type Parametros = Record<string, string | string[] | undefined>;
export const um = (p: Parametros, k: string) => (Array.isArray(p[k]) ? p[k][0] : p[k]) ?? "";
export const opcao = <T extends string>(p: Parametros, k: string, validas: readonly T[]): T | "" =>
  (validas as readonly string[]).includes(um(p, k)) ? (um(p, k) as T) : "";
export const dia = (p: Parametros, k: string) => (/^\d{4}-\d{2}-\d{2}$/.test(um(p, k)) && !isNaN(Date.parse(um(p, k))) ? um(p, k) : "");
export const pagina = (p: Parametros) => Math.min(Math.max(1, parseInt(um(p, "pagina"), 10) || 1), 100000);
export const uuid = (v: string) => (/^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(v) ? v : "");
