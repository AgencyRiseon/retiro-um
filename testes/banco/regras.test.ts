// Regras do banco num Postgres embutido (PGlite): sem servidor, sem rede, sem chaves.
// A tabela auth.users e auth.uid() são substitutos mínimos do Supabase Auth.
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { randomUUID, createHash } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";

let db: PGlite;
const ADMIN = randomUUID();
const ADMIN2 = randomUUID();
const hash = (t: string) => createHash("sha256").update(t).digest("hex");
type Linha = Record<string, unknown>;

/** Executa como um usuário do Supabase (papel + auth.uid()), igual à API faz. */
async function como<T = Linha>(papel: "anon" | "authenticated" | "service_role", uid: string | null, sql: string, params: unknown[] = []) {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [uid ?? ""]);
    await tx.exec(`set local role ${papel}`);
    return (await tx.query<T>(sql, params)).rows;
  });
}
const admin = <T = Linha>(sql: string, p: unknown[] = [], uid = ADMIN) => como<T>("authenticated", uid, sql, p);
const dono = async <T = Linha>(sql: string, p: unknown[] = []) => (await db.query<T>(sql, p)).rows;

let seq = 0;
async function cadastrar(nome: string, uid = ADMIN) {
  const token = randomUUID();
  seq++;
  const [r] = await admin<{ participante_id: string; primeiro_numero: number; ultimo_numero: number }>(
    "select * from admin_cadastrar_participante($1,$2,'Rua das Barracas, 10, Centro','Pai de Teste','Mãe de Teste','2005-03-10',$3,$4)",
    [nome, `1199${String(1000000 + seq)}`, randomUUID(), hash(token)], uid);
  return { ...r, token };
}
async function ativar(token: string, email: string) {
  const uid = randomUUID();
  await dono("insert into auth.users (id, email) values ($1,$2)", [uid, email]);
  await como("service_role", null, "select servidor_ativar_convite($1,$2,$3)", [hash(token), uid, email]);
  return uid;
}
const vender = (uid: string, numero: number, nome = "Compradora Silva") =>
  como<{ id: string }>("authenticated", uid, "select registrar_venda($1,$2,'11988887777','compradora@exemplo.com') as id", [numero, nome]);

let p1: Awaited<ReturnType<typeof cadastrar>>, p2: typeof p1, u1: string, u2: string;

beforeAll(async () => {
  db = await PGlite.create();
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    create schema auth; create table auth.users (id uuid primary key, email text);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated, service_role;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant all on functions to anon, authenticated, service_role;`);
  for (const f of readdirSync("supabase/migrations").sort()) await db.exec(readFileSync(`supabase/migrations/${f}`, "utf8"));
  for (const id of [ADMIN, ADMIN2]) {
    await dono("insert into auth.users (id) values ($1)", [id]);
    await como("service_role", null, "select servidor_criar_admin($1,'Admin Teste')", [id]);
  }
  p1 = await cadastrar("João Conceição");
  p2 = await cadastrar("Maria Souza", ADMIN2);
  u1 = await ativar(p1.token, "joao@exemplo.com");
  u2 = await ativar(p2.token, "maria@exemplo.com");
});

describe("distribuição dos 70 números", () => {
  it("segue a sequência global", () => {
    expect([p1.primeiro_numero, p1.ultimo_numero]).toEqual([1, 70]);
    expect([p2.primeiro_numero, p2.ultimo_numero]).toEqual([71, 140]);
  });
  it("cadastros disparados juntos recebem faixas distintas e completas", async () => {
    // PGlite tem uma conexão: isto prova a numeração, não a disputa real por lock.
    const r = await Promise.all(Array.from({ length: 12 }, (_, i) => cadastrar(`Lote ${i}`, i % 2 ? ADMIN : ADMIN2)));
    const inicios = r.map((x) => x.primeiro_numero).sort((a, b) => a - b);
    expect(inicios).toEqual(Array.from({ length: 12 }, (_, i) => 141 + i * 70));
    const [c] = await dono<{ t: number; d: number }>("select count(*)::int t, count(distinct numero)::int d from numeros");
    expect(c).toEqual({ t: 14 * 70, d: 14 * 70 });
    expect(await dono("select participante_id from numeros group by 1 having count(*) <> 70")).toEqual([]);
  });
  it("falha no meio desfaz tudo e não abre buraco na sequência", async () => {
    // Hash repetido faz a criação do convite (último passo) falhar.
    await expect(admin("select * from admin_cadastrar_participante('Vai Falhar','11999990000','Rua A, 100','Pai Um','Mãe Um','2001-01-01',$1,$2)",
      [randomUUID(), hash(p1.token)])).rejects.toThrow(/convites_token_hash_key/);
    expect(await dono("select 1 from participantes where nome='Vai Falhar'")).toEqual([]);
    expect((await cadastrar("Depois da Falha")).primeiro_numero).toBe(141 + 12 * 70);
  });
  it("recusa cadastro repetido e participante sem 70 números", async () => {
    await expect(admin("select * from admin_cadastrar_participante('JOAO conceicao',(select telefone from participantes where id=$1),'Rua A, 100','Pai Um','Mãe Um','2005-03-10',$2,$3)",
      [p1.participante_id, randomUUID(), hash("x")])).rejects.toThrow(/participantes_sem_repeticao/);
    await expect(dono("delete from numeros where numero = 5")).rejects.toThrow(/DISTRIBUICAO_INCOMPLETA/);
  });
});

describe("compatibilidade com a API do Supabase", () => {
  it("nenhuma função faz UPDATE ou DELETE sem WHERE (a extensão safeupdate recusa)", async () => {
    const funcoes = await dono<{ nome: string; prosrc: string }>(
      "select p.proname as nome, p.prosrc from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname in ('public','privado')");
    expect(funcoes.length).toBeGreaterThan(20);
    const semWhere = funcoes.flatMap((f) => (f.prosrc.match(/(update|delete from)\s+(public|privado)\.[^;]*;/gi) ?? [])
      .filter((c) => !/\bwhere\b/i.test(c)).map((c) => `${f.nome}: ${c}`));
    expect(semWhere).toEqual([]);
  });
});

describe("convites", () => {
  it("não funciona duas vezes", async () => {
    await expect(ativar(p1.token, "outro@exemplo.com")).rejects.toThrow(/CONVITE_USADO/);
  });
  it("novo convite revoga o anterior; revogado e expirado não ativam", async () => {
    const p = await cadastrar("Convite Trocado");
    const novo = randomUUID();
    await admin("select admin_gerar_convite($1,$2,$3)", [p.participante_id, randomUUID(), hash(novo)]);
    await expect(ativar(p.token, "a@exemplo.com")).rejects.toThrow(/CONVITE_REVOGADO/);
    await dono("update convites set expira_em = now() - interval '1 minute' where token_hash = $1", [hash(novo)]);
    expect((await como("service_role", null, "select * from servidor_consultar_convite($1)", [hash(novo)]))[0]).toEqual({ situacao: "expirado", nome: null });
    await expect(ativar(novo, "b@exemplo.com")).rejects.toThrow(/CONVITE_EXPIRADO/);
  });
  it("grava só o hash e o navegador não acessa as funções de ativação", async () => {
    expect(await dono("select 1 from convites where token_hash = $1", [p1.token])).toEqual([]);
    for (const papel of ["anon", "authenticated"] as const)
      await expect(como(papel, u1, "select * from servidor_consultar_convite('x')")).rejects.toThrow(/permission denied/);
    await expect(como("authenticated", u1, "select servidor_criar_admin($1,'Invasor')", [u1])).rejects.toThrow(/permission denied/);
  });
});

describe("inscrições", () => {
  const inscrever = (nome: string) => como("service_role", null,
    "select servidor_registrar_inscricao($1,'11977776666','Rua B, 20, Centro','Pai Inscrito','Mãe Inscrita')", [nome]);
  const idDe = async (nome: string) => (await dono<{ id: string }>("select id from inscricoes where nome=$1 and situacao='pendente'", [nome]))[0].id;
  const aprovar = (id: string, nome: string, token = randomUUID() as string) => admin<{ participante_id: string; primeiro_numero: number; ultimo_numero: number }>(
    "select * from admin_aprovar_inscricao($1,$2,'11977776666','Rua B, 20, Centro','Pai Inscrito','Mãe Inscrita','2006-05-04',$3,$4)", [id, nome, randomUUID(), hash(token)]);

  it("pedido não gasta números, repetição não duplica e só o administrador lê", async () => {
    const antes = await dono("select ultimo_numero from privado.numeracao");
    await inscrever("Ana Inscrita");
    await inscrever("ANA inscrita");
    expect(await dono("select ultimo_numero from privado.numeracao")).toEqual(antes);
    expect(await admin("select nome, situacao from inscricoes")).toEqual([{ nome: "Ana Inscrita", situacao: "pendente" }]);
    expect(await como("authenticated", u1, "select 1 from inscricoes")).toEqual([]);
    for (const papel of ["anon", "authenticated"] as const)
      await expect(como(papel, u1, "select servidor_registrar_inscricao('a','a','a','a','a')")).rejects.toThrow(/permission denied/);
  });
  it("aprovar gera 70 números e convite válido, uma única vez", async () => {
    const id = await idDe("Ana Inscrita"), token = randomUUID();
    const [r] = await aprovar(id, "Ana Inscrita", token);
    expect(r.ultimo_numero - r.primeiro_numero).toBe(69);
    expect(await dono("select situacao, participante_id, decidida_por from inscricoes where id=$1", [id]))
      .toEqual([{ situacao: "aprovada", participante_id: r.participante_id, decidida_por: ADMIN }]);
    expect((await como("service_role", null, "select situacao from servidor_consultar_convite($1)", [hash(token)]))[0]).toEqual({ situacao: "valido" });
    await expect(aprovar(id, "Ana Inscrita")).rejects.toThrow(/INSCRICAO_NAO_PENDENTE/);
  });
  it("recusada não pode ser aprovada, e a pessoa pode se inscrever de novo", async () => {
    await inscrever("Beto Inscrito");
    const id = await idDe("Beto Inscrito");
    await admin("select admin_recusar_inscricao($1)", [id]);
    await expect(aprovar(id, "Beto Inscrito")).rejects.toThrow(/INSCRICAO_NAO_PENDENTE/);
    await inscrever("Beto Inscrito");
    expect(await idDe("Beto Inscrito")).not.toBe(id);
  });
  it("freia envio em massa", async () => {
    await dono("insert into inscricoes (nome,telefone,endereco,nome_pai,nome_mae,situacao,decidida_em) select 'Robô '||g,'11900000000','Rua C, 1','Pai','Mãe','recusada',now() from generate_series(1,200) g");
    await expect(inscrever("Mais Uma")).rejects.toThrow(/INSCRICOES_LIMITE/);
  });
});

describe("vendas", () => {
  it("registra, atualiza indicadores e recusa a segunda venda", async () => {
    await vender(u1, 7);
    await expect(vender(u1, 7, "Outra Pessoa")).rejects.toThrow(/NUMERO_JA_VENDIDO/);
    const [v] = await como<{ vendidos: number; disponiveis: number }>("authenticated", u1, "select vendidos, disponiveis from vw_participantes");
    expect(v).toEqual({ vendidos: 1, disponiveis: 69 });
    const [{ i }] = await admin<{ i: Record<string, number> }>("select admin_indicadores() i");
    expect(i).toMatchObject({ vendidos: 1, ativadas: 2, distribuidos: i.participantes * 70 });
  });
  it("recusa número de outro participante e número inexistente com a mesma resposta", async () => {
    await expect(vender(u1, 71)).rejects.toThrow(/NUMERO_NAO_PERTENCE/);
    await expect(vender(u1, 999999)).rejects.toThrow(/NUMERO_NAO_PERTENCE/);
  });
  it("índice único barra venda duplicada mesmo fora da função", async () => {
    await expect(dono("insert into vendas (numero,participante_id,comprador_id,registrada_por,teste) select numero,participante_id,comprador_id,registrada_por,teste from vendas where numero=7"))
      .rejects.toThrow(/vendas_uma_ativa_por_numero/);
  });
  it("cancelamento exige motivo, preserva histórico, libera o número e permite revender", async () => {
    const [{ id }] = await vender(u1, 8);
    await expect(admin("select admin_cancelar_venda($1,'  ')", [id])).rejects.toThrow(/MOTIVO_OBRIGATORIO/);
    await expect(como("authenticated", u1, "select admin_cancelar_venda($1,'quero cancelar')", [id])).rejects.toThrow(/SEM_PERMISSAO/);
    await admin("select admin_cancelar_venda($1,'Comprador desistiu')", [id], ADMIN2);
    await expect(admin("select admin_cancelar_venda($1,'Comprador desistiu')", [id])).rejects.toThrow(/VENDA_JA_CANCELADA/);
    const [h] = await dono("select cancelada_por, motivo_cancelamento, cancelada_em is not null as data from vendas where id=$1", [id]);
    expect(h).toEqual({ cancelada_por: ADMIN2, motivo_cancelamento: "Comprador desistiu", data: true });
    await vender(u1, 8, "Novo Comprador");
    expect(await dono("select 1 from vendas where numero=8")).toHaveLength(2);
    await expect(dono("delete from vendas where id=$1", [id])).rejects.toThrow(/REGISTRO_PERMANENTE/);
  });
});

describe("isolamento e permissões", () => {
  const tabelas = ["perfis", "participantes", "numeros", "compradores", "vendas", "convites", "auditoria", "configuracoes", "inscricoes",
    "vw_participantes", "vw_vendas", "vw_numeros", "vw_compradores", "vw_vendas_por_dia", "vw_auditoria"];
  it("participante só enxerga os próprios registros", async () => {
    await vender(u2, 71, "Cliente da Maria");
    for (const t of ["numeros", "compradores", "vendas", "vw_vendas", "vw_numeros", "vw_compradores"])
      expect(await como("authenticated", u1, `select 1 from ${t} where participante_id <> $1`, [p1.participante_id]), t).toEqual([]);
    expect(await como("authenticated", u1, "select id from participantes")).toEqual([{ id: p1.participante_id }]);
    for (const t of ["convites", "auditoria", "configuracoes"]) expect(await como("authenticated", u1, `select 1 from ${t}`), t).toEqual([]);
  });
  it("visitante não lê nenhuma tabela nem registra venda", async () => {
    for (const t of tabelas) await expect(como("anon", null, `select * from ${t}`), t).rejects.toThrow(/permission denied/);
    await expect(como("anon", null, "select registrar_venda(1,'Abc Def','11988887777','a@b.co')")).rejects.toThrow(/permission denied/);
    expect(await como("anon", null, "select modo from info_publica()")).toEqual([{ modo: "teste" }]);
  });
  it("ninguém escreve direto nas tabelas, nem o admin", async () => {
    for (const uid of [u1, ADMIN]) for (const t of tabelas.slice(0, 9)) {
      await expect(como("authenticated", uid, `delete from ${t}`), t).rejects.toThrow(/permission denied/);
    }
    await expect(como("authenticated", u1, "update perfis set papel='admin'")).rejects.toThrow(/permission denied/);
  });
  it("participante não executa nenhuma função administrativa", async () => {
    const chamadas = ["admin_indicadores()", "admin_definir_bloqueio(gen_random_uuid(),true)", "admin_revogar_convite(gen_random_uuid())",
      "admin_gerar_convite(gen_random_uuid(),gen_random_uuid(),'x')", "admin_salvar_configuracoes('','','','',7)", "admin_liberar_campanha('abc','abc')",
      "admin_pausar_campanha(true)", "admin_recusar_inscricao(gen_random_uuid())",
      "admin_aprovar_inscricao(gen_random_uuid(),'a','a','a','a','a','2000-01-01',gen_random_uuid(),'a')", "admin_registrar_exportacao('x',1)", "admin_editar_participante(gen_random_uuid(),'a','a','a','a','a','2000-01-01')",
      "admin_cadastrar_participante('a','a','a','a','a','2000-01-01',gen_random_uuid(),'a')"];
    for (const c of chamadas) await expect(como("authenticated", u1, `select ${c}`), c).rejects.toThrow(/SEM_PERMISSAO/);
  });
  it("bloqueio corta leitura e venda na hora; reativação devolve", async () => {
    await admin("select admin_definir_bloqueio($1,true)", [p2.participante_id]);
    expect(await como("authenticated", u2, "select 1 from numeros")).toEqual([]);
    await expect(vender(u2, 72)).rejects.toThrow(/SEM_PERMISSAO/);
    await admin("select admin_definir_bloqueio($1,false)", [p2.participante_id]);
    expect(await como("authenticated", u2, "select 1 from numeros")).toHaveLength(70);
  });
  it("auditoria é permanente e registra quem fez", async () => {
    const r = await admin<{ acao: string }>("select distinct acao from vw_auditoria where usuario is not null");
    expect(r.map((x) => x.acao)).toEqual(expect.arrayContaining(["participante_cadastrado", "convite_gerado", "venda_cancelada", "participante_bloqueado", "conta_ativada"]));
    await expect(dono("delete from auditoria")).rejects.toThrow(/REGISTRO_PERMANENTE/);
  });
});

describe("liberação da campanha", () => {
  it("exige autorização, encerra os testes e pausa bloqueia vendas", async () => {
    await expect(admin("select admin_liberar_campanha('','')")).rejects.toThrow(/AUTORIZACAO_OBRIGATORIA/);
    const [{ n }] = await admin<{ n: number }>("select admin_liberar_campanha('Modalidade X','Processo 123') n");
    expect(n).toBe(3);
    expect(await dono("select 1 from numeros where status='vendido'")).toEqual([]);
    await vender(u1, 1);
    expect(await dono("select teste from vendas where numero=1 and cancelada_em is null")).toEqual([{ teste: false }]);
    await admin("select admin_pausar_campanha(true)");
    await expect(vender(u1, 2)).rejects.toThrow(/CAMPANHA_PAUSADA/);
  });
});
