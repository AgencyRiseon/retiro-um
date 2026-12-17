import readXlsxFile from "read-excel-file/node";
import { afterEach, describe, expect, it, vi } from "vitest";
import { termoBusca } from "@/lib/busca";
import { formatoValido, hashDoToken, linkDoConvite, novoConvite } from "@/lib/convite";
import { linkWhatsApp, numero4, telefone } from "@/lib/formato";
import { gerarPlanilha } from "@/lib/planilha";
import { falhaDoBanco } from "@/lib/resultado";
import { esquemaAtivar, esquemaComprador, esquemaParticipante } from "@/lib/validacao";

describe("planilha", () => {
  it("gera .xlsx com cabeçalho e dados, e texto com '=' não vira fórmula", async () => {
    const b = await gerarPlanilha("Números disponíveis por participante", {
      colunas: [{ titulo: "Participante", largura: 30 }, { titulo: "Vendas", largura: 10, numero: true }],
      linhas: [["João Conceição", 12], ['=HYPERLINK("http://x")', 0]],
    });
    const lido = JSON.stringify(await readXlsxFile(b));
    for (const t of ["Participante", "Vendas", "João Conceição", "12", "=HYPERLINK"]) expect(lido).toContain(t);
  });
});
describe("convite", () => {
  afterEach(() => vi.unstubAllEnvs());
  it("sem CONVITE_SEGREDO, usa um segredo derivado da chave secreta", () => {
    vi.stubEnv("CONVITE_SEGREDO", "");
    vi.stubEnv("SUPABASE_SECRET_KEY", "chave-a");
    const c = novoConvite();
    expect(linkDoConvite(c.id, c.hash)).toBe(c.link);
    vi.stubEnv("SUPABASE_SECRET_KEY", "chave-b");
    expect(linkDoConvite(c.id, c.hash)).toBeNull();
  });
  it("cada token é diferente, tem 256 bits e pode ser recalculado só com o segredo", () => {
    const a = novoConvite(), b = novoConvite();
    const token = a.link.split("/").pop()!;
    expect(formatoValido(token)).toBe(true);
    expect(a.link).not.toBe(b.link);
    expect(hashDoToken(token)).toBe(a.hash);
    expect(linkDoConvite(a.id, a.hash)).toBe(a.link);
    expect(linkDoConvite(b.id, a.hash)).toBeNull();
  });
});
describe("validação", () => {
  const comprador = { nome: "Ana Lima", telefone: "(11) 98765-4321", email: " Ana@Exemplo.com " };
  it("normaliza telefone e e-mail", () => {
    expect(esquemaComprador.parse(comprador)).toEqual({ nome: "Ana Lima", telefone: "11987654321", email: "ana@exemplo.com" });
    expect(esquemaComprador.parse({ ...comprador, telefone: "+55 11 3456-7890" }).telefone).toBe("1134567890");
  });
  it("recusa dados incompletos", () => {
    for (const ruim of [{ nome: "Ana" }, { telefone: "98765-4321" }, { email: "ana@" }, { nome: "" }])
      expect(esquemaComprador.safeParse({ ...comprador, ...ruim }).success, JSON.stringify(ruim)).toBe(false);
    const p = { nome: "Ana Lima", telefone: "11987654321", endereco: "Rua A, 10", nome_pai: "José", nome_mae: "Rita" };
    expect(esquemaParticipante.safeParse({ ...p, data_nascimento: "2005-02-28" }).success).toBe(true);
    for (const d of ["", "2005-02-31", "2999-01-01", "1800-01-01"]) expect(esquemaParticipante.safeParse({ ...p, data_nascimento: d }).success, d).toBe(false);
  });
  it("exige senhas iguais com 8 caracteres", () => {
    expect(esquemaAtivar.safeParse({ email: "a@b.co", senha: "12345678", confirmacao: "12345678" }).success).toBe(true);
    const r = esquemaAtivar.safeParse({ email: "a@b.co", senha: "12345678", confirmacao: "x" });
    expect(r.error?.issues[0].path).toEqual(["confirmacao"]);
  });
});
describe("formatos e mensagens", () => {
  it("formata número, telefone, busca e WhatsApp", () => {
    expect([numero4(7), numero4(10500)]).toEqual(["0007", "10500"]);
    expect(telefone("11987654321")).toBe("(11) 98765-4321");
    expect([termoBusca("João 100%"), termoBusca("(11) 9876"), termoBusca("  ")]).toEqual(["%joao 100\\%%", "%119876%", null]);
    expect(linkWhatsApp("11987654321", "Ana Lima", "http://x/ativar/t")).toMatch(/^https:\/\/wa\.me\/5511987654321\?text=Ol%C3%A1%2C%20Ana/);
  });
  it("não vaza erro técnico para a tela", () => {
    expect(falhaDoBanco({ message: "NUMERO_JA_VENDIDO" }).mensagem).toContain("já foi vendido");
    expect(falhaDoBanco({ message: 'relation "x" does not exist' }).mensagem).not.toContain("relation");
  });
});
