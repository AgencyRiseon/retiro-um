import "server-only";
import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";

/**
 * O token é um HMAC-SHA256 (256 bits) de um id aleatório, com um segredo que só o servidor tem.
 * O banco guarda apenas o hash. Como o servidor consegue recalcular o token, o admin pode
 * copiar o link de novo sem que ele tenha sido gravado em lugar nenhum.
 */
const tokenDoConvite = (id: string) =>
  createHmac("sha256", env.conviteSegredo).update(`convite:${id}`).digest("base64url");

export const hashDoToken = (token: string) => createHash("sha256").update(token).digest("hex");
export const formatoValido = (token: string) => /^[A-Za-z0-9_-]{43}$/.test(token);

export function novoConvite() {
  const id = randomUUID();
  const token = tokenDoConvite(id);
  return { id, hash: hashDoToken(token), link: linkDoToken(token) };
}

const linkDoToken = (token: string) => `${env.siteUrl}/ativar/${token}`;

/** Nulo quando o segredo mudou desde a emissão; nesse caso é preciso gerar outro convite. */
export function linkDoConvite(id: string, hashGravado: string): string | null {
  const token = tokenDoConvite(id);
  const a = Buffer.from(hashDoToken(token)), b = Buffer.from(hashGravado);
  return a.length === b.length && timingSafeEqual(a, b) ? linkDoToken(token) : null;
}
