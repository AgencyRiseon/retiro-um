-- RETiro UM: estrutura, regras de negócio e permissões.
-- Princípio: os clientes (navegador ou API) só LEEM tabelas, filtradas por RLS.
-- Toda ESCRITA passa por funções que validam perfil, propriedade e estado.

create schema if not exists privado;
revoke all on schema privado from public;

-- ---------------------------------------------------------------- utilitários

-- Texto sem acento e em minúsculas, para busca.
create function public.normalizar(t text) returns text
language sql immutable parallel safe set search_path = ''
as $$
  select pg_catalog.translate(pg_catalog.lower(coalesce(t, '')),
    'áàâãäéèêëíìîïóòôõöúùûüçñ', 'aaaaaeeeeiiiiooooouuuucn')
$$;

-- ------------------------------------------------------------------- tabelas

create table public.perfis (
  id         uuid primary key references auth.users (id) on delete cascade,
  papel      text not null check (papel in ('admin', 'participante')),
  nome       text not null check (length(btrim(nome)) between 3 and 150),
  ativo      boolean not null default true,
  criado_em  timestamptz not null default now()
);
comment on table public.perfis is 'Usuários do sistema. Senhas ficam somente no Supabase Auth.';

create table public.participantes (
  id              uuid primary key default gen_random_uuid(),
  ordem           integer not null unique,
  usuario_id      uuid unique references public.perfis (id) on delete restrict,
  nome            text not null check (length(btrim(nome)) between 3 and 150),
  telefone        text not null check (telefone ~ '^[1-9][0-9]{9,10}$'),
  endereco        text not null check (length(btrim(endereco)) between 5 and 300),
  nome_pai        text not null check (length(btrim(nome_pai)) between 3 and 150),
  nome_mae        text not null check (length(btrim(nome_mae)) between 3 and 150),
  data_nascimento date not null check (data_nascimento >= date '1900-01-01'),
  email           text,
  bloqueado       boolean not null default false,
  situacao        text not null generated always as (
                    case when bloqueado then 'bloqueado'
                         when usuario_id is null then 'pendente'
                         else 'ativo' end) stored,
  busca           text not null generated always as (
                    public.normalizar(nome) || ' ' || telefone || ' ' || coalesce(lower(email), '')) stored,
  ativado_em      timestamptz,
  criado_por      uuid not null references public.perfis (id),
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now()
);
-- Evita gastar 70 números duas vezes com o mesmo cadastro (ex.: duplo clique).
create unique index participantes_sem_repeticao
  on public.participantes (public.normalizar(nome), telefone, data_nascimento);

create table public.convites (
  id              uuid primary key,
  participante_id uuid not null references public.participantes (id) on delete restrict,
  token_hash      text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  criado_por      uuid not null references public.perfis (id),
  criado_em       timestamptz not null default now(),
  expira_em       timestamptz not null,
  usado_em        timestamptz,
  revogado_em     timestamptz,
  check (usado_em is null or revogado_em is null)
);
comment on column public.convites.token_hash is 'SHA-256 do token. O token em si nunca é gravado.';
-- No máximo um convite em aberto por participante.
create unique index convites_um_aberto on public.convites (participante_id)
  where usado_em is null and revogado_em is null;

create table public.numeros (
  numero          integer primary key check (numero > 0),
  participante_id uuid not null references public.participantes (id) on delete restrict,
  status          text not null default 'disponivel' check (status in ('disponivel', 'vendido')),
  unique (numero, participante_id)
);
create index numeros_participante on public.numeros (participante_id, status);

create table public.compradores (
  id              uuid primary key default gen_random_uuid(),
  participante_id uuid not null references public.participantes (id) on delete restrict,
  nome            text not null check (length(btrim(nome)) between 3 and 150),
  telefone        text not null check (telefone ~ '^[1-9][0-9]{9,10}$'),
  email           text not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 254),
  busca           text not null generated always as (
                    public.normalizar(nome) || ' ' || telefone || ' ' || lower(email)) stored,
  criado_em       timestamptz not null default now(),
  unique (id, participante_id),
  unique (participante_id, nome, telefone, email)
);

create table public.vendas (
  id                  uuid primary key default gen_random_uuid(),
  numero              integer not null,
  participante_id     uuid not null,
  comprador_id        uuid not null,
  registrada_por      uuid not null references public.perfis (id),
  vendida_em          timestamptz not null default now(),
  teste               boolean not null,
  cancelada_em        timestamptz,
  cancelada_por       uuid references public.perfis (id),
  motivo_cancelamento text,
  foreign key (numero, participante_id) references public.numeros (numero, participante_id) on delete restrict,
  foreign key (comprador_id, participante_id) references public.compradores (id, participante_id) on delete restrict,
  check (
    (cancelada_em is null and cancelada_por is null and motivo_cancelamento is null) or
    (cancelada_em is not null and cancelada_por is not null and length(btrim(motivo_cancelamento)) >= 5)
  )
);
-- Segunda barreira contra venda duplicada: só uma venda ativa por número.
create unique index vendas_uma_ativa_por_numero on public.vendas (numero) where cancelada_em is null;
create index vendas_participante on public.vendas (participante_id, vendida_em desc);
create index vendas_comprador on public.vendas (comprador_id);
create index vendas_data on public.vendas (vendida_em desc);

create table public.auditoria (
  id          bigint generated always as identity primary key,
  ocorrido_em timestamptz not null default now(),
  usuario_id  uuid references public.perfis (id) on delete restrict,
  acao        text not null,
  entidade    text not null,
  entidade_id text,
  detalhes    jsonb not null default '{}'
);
create index auditoria_data on public.auditoria (ocorrido_em desc);

create table public.configuracoes (
  id                    boolean primary key default true check (id),
  modo                  text not null default 'teste' check (modo in ('teste', 'liberada', 'pausada')),
  modalidade            text,
  autorizacao           text,
  liberada_em           timestamptz,
  liberada_por          uuid references public.perfis (id),
  validade_convite_dias integer not null default 7 check (validade_convite_dias between 1 and 60),
  apresentacao          text not null default '' check (length(apresentacao) <= 2000),
  data_texto            text not null default 'Em fevereiro' check (length(data_texto) <= 120),
  local_texto           text not null default '' check (length(local_texto) <= 200),
  contato_texto         text not null default '' check (length(contato_texto) <= 200),
  atualizado_em         timestamptz not null default now(),
  check (modo = 'teste' or (modalidade is not null and autorizacao is not null and liberada_em is not null))
);
insert into public.configuracoes default values;

-- Linha única que guarda o último número distribuído. O lock nela serializa os
-- cadastros; diferente de uma sequence, volta atrás junto com a transação.
create table privado.numeracao (
  id             boolean primary key default true check (id),
  ultimo_numero  integer not null default 0,
  ultima_ordem   integer not null default 0
);
insert into privado.numeracao default values;

-- ------------------------------------------------------ garantias de integridade

-- Ao confirmar a transação, todo participante precisa ter exatamente 70 números.
create function privado.conferir_70() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare v_id uuid; v_total integer;
begin
  if tg_table_name = 'participantes' then v_id := new.id;
  elsif tg_op = 'DELETE' then v_id := old.participante_id;
  else v_id := new.participante_id; end if;
  select count(*) into v_total from public.numeros where participante_id = v_id;
  if v_total <> 70 then
    raise exception 'DISTRIBUICAO_INCOMPLETA' using detail = format('%s números', v_total);
  end if;
  return null;
end $$;
create constraint trigger participante_tem_70 after insert on public.participantes
  deferrable initially deferred for each row execute function privado.conferir_70();
create constraint trigger numeros_mantem_70 after insert or delete on public.numeros
  deferrable initially deferred for each row execute function privado.conferir_70();

create function privado.impedir_alteracao() returns trigger
language plpgsql set search_path = ''
as $$ begin raise exception 'REGISTRO_PERMANENTE'; end $$;
create trigger auditoria_permanente before update or delete on public.auditoria
  for each row execute function privado.impedir_alteracao();
create trigger vendas_sem_exclusao before delete on public.vendas
  for each row execute function privado.impedir_alteracao();
-- O dono de um número nunca muda.
create function privado.numero_fixo() returns trigger
language plpgsql set search_path = ''
as $$ begin
  if new.numero <> old.numero or new.participante_id <> old.participante_id then
    raise exception 'REGISTRO_PERMANENTE';
  end if;
  return new;
end $$;
create trigger numeros_dono_fixo before update on public.numeros
  for each row execute function privado.numero_fixo();

-- --------------------------------------------------------- identidade do usuário

create function privado.eh_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.perfis
    where id = (select auth.uid()) and papel = 'admin' and ativo)
$$;

-- Id do participante logado; nulo se não houver, ou se estiver bloqueado.
create function privado.meu_participante() returns uuid
language sql stable security definer set search_path = ''
as $$
  select p.id from public.participantes p
  join public.perfis f on f.id = p.usuario_id
  where p.usuario_id = (select auth.uid()) and not p.bloqueado and f.ativo and f.papel = 'participante'
$$;

create function privado.exigir_admin() returns uuid
language plpgsql stable security definer set search_path = ''
as $$ begin
  if not privado.eh_admin() then raise exception 'SEM_PERMISSAO' using errcode = '42501'; end if;
  return auth.uid();
end $$;

create function privado.auditar(p_usuario uuid, p_acao text, p_entidade text, p_id text, p_detalhes jsonb default '{}')
returns void language sql security definer set search_path = ''
as $$
  insert into public.auditoria (usuario_id, acao, entidade, entidade_id, detalhes)
  values (p_usuario, p_acao, p_entidade, p_id, coalesce(p_detalhes, '{}'))
$$;

create function privado.novo_convite(p_participante uuid, p_convite uuid, p_hash text, p_admin uuid)
returns timestamptz language plpgsql security definer set search_path = ''
as $$
declare v_expira timestamptz;
begin
  update public.convites set revogado_em = now()
   where participante_id = p_participante and usado_em is null and revogado_em is null;
  select now() + make_interval(days => validade_convite_dias) into v_expira from public.configuracoes;
  insert into public.convites (id, participante_id, token_hash, criado_por, expira_em)
  values (p_convite, p_participante, p_hash, p_admin, v_expira);
  return v_expira;
end $$;

-- ------------------------------------------------------------ funções do admin

create function public.admin_cadastrar_participante(
  p_nome text, p_telefone text, p_endereco text, p_nome_pai text, p_nome_mae text,
  p_data_nascimento date, p_convite_id uuid, p_token_hash text)
returns table (participante_id uuid, primeiro_numero integer, ultimo_numero integer, convite_expira_em timestamptz)
language plpgsql security definer set search_path = ''
as $$
declare
  v_admin uuid := privado.exigir_admin();
  v_id uuid; v_ini integer; v_ordem integer; v_expira timestamptz;
begin
  if p_data_nascimento is null or p_data_nascimento >= (now() at time zone 'America/Sao_Paulo')::date then
    raise exception 'DATA_INVALIDA';
  end if;

  -- Um cadastro por vez passa daqui; o próximo espera o commit deste.
  select n.ultimo_numero + 1, n.ultima_ordem + 1 into v_ini, v_ordem from privado.numeracao n for update;

  insert into public.participantes (ordem, nome, telefone, endereco, nome_pai, nome_mae, data_nascimento, criado_por)
  values (v_ordem, btrim(p_nome), p_telefone, btrim(p_endereco), btrim(p_nome_pai), btrim(p_nome_mae), p_data_nascimento, v_admin)
  returning id into v_id;

  insert into public.numeros (numero, participante_id)
  select g, v_id from generate_series(v_ini, v_ini + 69) g;

  update privado.numeracao set ultimo_numero = v_ini + 69, ultima_ordem = v_ordem;

  v_expira := privado.novo_convite(v_id, p_convite_id, p_token_hash, v_admin);
  perform privado.auditar(v_admin, 'participante_cadastrado', 'participante', v_id::text,
    jsonb_build_object('nome', btrim(p_nome), 'numeros', format('%s a %s', v_ini, v_ini + 69)));

  return query select v_id, v_ini, v_ini + 69, v_expira;
end $$;

create function public.admin_editar_participante(
  p_id uuid, p_nome text, p_telefone text, p_endereco text, p_nome_pai text, p_nome_mae text, p_data_nascimento date)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_admin uuid := privado.exigir_admin(); v_antes public.participantes; v_campos text[];
begin
  if p_data_nascimento is null or p_data_nascimento >= (now() at time zone 'America/Sao_Paulo')::date then
    raise exception 'DATA_INVALIDA';
  end if;
  select * into v_antes from public.participantes where id = p_id for update;
  if not found then raise exception 'PARTICIPANTE_NAO_ENCONTRADO'; end if;

  update public.participantes set nome = btrim(p_nome), telefone = p_telefone, endereco = btrim(p_endereco),
    nome_pai = btrim(p_nome_pai), nome_mae = btrim(p_nome_mae), data_nascimento = p_data_nascimento, atualizado_em = now()
  where id = p_id;
  update public.perfis set nome = btrim(p_nome) where id = v_antes.usuario_id;

  -- A auditoria guarda quais campos mudaram, sem copiar os dados pessoais.
  v_campos := array_remove(array[
    case when v_antes.nome <> btrim(p_nome) then 'nome' end,
    case when v_antes.telefone <> p_telefone then 'telefone' end,
    case when v_antes.endereco <> btrim(p_endereco) then 'endereço' end,
    case when v_antes.nome_pai <> btrim(p_nome_pai) then 'nome do pai' end,
    case when v_antes.nome_mae <> btrim(p_nome_mae) then 'nome da mãe' end,
    case when v_antes.data_nascimento <> p_data_nascimento then 'data de nascimento' end], null);
  perform privado.auditar(v_admin, 'participante_editado', 'participante', p_id::text,
    jsonb_build_object('nome', btrim(p_nome), 'campos', array_to_string(v_campos, ', ')));
end $$;

create function public.admin_definir_bloqueio(p_id uuid, p_bloquear boolean)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_admin uuid := privado.exigir_admin(); v_nome text;
begin
  update public.participantes set bloqueado = p_bloquear, atualizado_em = now()
   where id = p_id and bloqueado is distinct from p_bloquear returning nome into v_nome;
  if not found then raise exception 'SITUACAO_JA_APLICADA'; end if;
  perform privado.auditar(v_admin, case when p_bloquear then 'participante_bloqueado' else 'participante_reativado' end,
    'participante', p_id::text, jsonb_build_object('nome', v_nome));
end $$;

create function public.admin_gerar_convite(p_participante_id uuid, p_convite_id uuid, p_token_hash text)
returns timestamptz language plpgsql security definer set search_path = ''
as $$
declare v_admin uuid := privado.exigir_admin(); v_p public.participantes; v_expira timestamptz;
begin
  select * into v_p from public.participantes where id = p_participante_id for update;
  if not found then raise exception 'PARTICIPANTE_NAO_ENCONTRADO'; end if;
  if v_p.usuario_id is not null then raise exception 'CONTA_JA_ATIVADA'; end if;
  if v_p.bloqueado then raise exception 'PARTICIPANTE_BLOQUEADO'; end if;
  v_expira := privado.novo_convite(p_participante_id, p_convite_id, p_token_hash, v_admin);
  perform privado.auditar(v_admin, 'convite_gerado', 'participante', p_participante_id::text, jsonb_build_object('nome', v_p.nome));
  return v_expira;
end $$;

create function public.admin_revogar_convite(p_participante_id uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_admin uuid := privado.exigir_admin();
begin
  update public.convites set revogado_em = now()
   where participante_id = p_participante_id and usado_em is null and revogado_em is null;
  if not found then raise exception 'SEM_CONVITE_ABERTO'; end if;
  perform privado.auditar(v_admin, 'convite_revogado', 'participante', p_participante_id::text,
    (select jsonb_build_object('nome', nome) from public.participantes where id = p_participante_id));
end $$;

create function public.admin_cancelar_venda(p_venda_id uuid, p_motivo text)
returns integer language plpgsql security definer set search_path = ''
as $$
declare v_admin uuid := privado.exigir_admin(); v public.vendas; v_numero integer;
begin
  if length(btrim(coalesce(p_motivo, ''))) < 5 then raise exception 'MOTIVO_OBRIGATORIO'; end if;
  select numero into v_numero from public.vendas where id = p_venda_id;
  if not found then raise exception 'VENDA_NAO_ENCONTRADA'; end if;
  -- Mesma ordem de locks do registro de venda: primeiro o número, depois a venda.
  perform 1 from public.numeros where numero = v_numero for update;
  select * into v from public.vendas where id = p_venda_id for update;
  if v.cancelada_em is not null then raise exception 'VENDA_JA_CANCELADA'; end if;

  update public.vendas set cancelada_em = now(), cancelada_por = v_admin, motivo_cancelamento = btrim(p_motivo)
   where id = p_venda_id;
  update public.numeros set status = 'disponivel' where numero = v_numero;
  perform privado.auditar(v_admin, 'venda_cancelada', 'venda', p_venda_id::text,
    jsonb_build_object('numero', v_numero, 'motivo', btrim(p_motivo)));
  return v_numero;
end $$;

create function public.admin_salvar_configuracoes(
  p_apresentacao text, p_data_texto text, p_local_texto text, p_contato_texto text, p_validade_convite_dias integer)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_admin uuid := privado.exigir_admin();
begin
  update public.configuracoes set apresentacao = btrim(p_apresentacao), data_texto = btrim(p_data_texto),
    local_texto = btrim(p_local_texto), contato_texto = btrim(p_contato_texto),
    validade_convite_dias = p_validade_convite_dias, atualizado_em = now() where id;
  perform privado.auditar(v_admin, 'configuracoes_salvas', 'configuracao', null);
end $$;

-- Sai do modo de testes. Exige registrar modalidade e autorização verificadas;
-- os registros feitos em teste são cancelados (com histórico) e os números voltam.
create function public.admin_liberar_campanha(p_modalidade text, p_autorizacao text)
returns integer language plpgsql security definer set search_path = ''
as $$
declare v_admin uuid := privado.exigir_admin(); v_modo text; v_total integer;
begin
  if length(btrim(coalesce(p_modalidade, ''))) < 3 or length(btrim(coalesce(p_autorizacao, ''))) < 3 then
    raise exception 'AUTORIZACAO_OBRIGATORIA';
  end if;
  select modo into v_modo from public.configuracoes for update;
  if v_modo <> 'teste' then raise exception 'CAMPANHA_JA_LIBERADA'; end if;

  perform 1 from public.numeros where status = 'vendido' order by numero for update;
  update public.numeros set status = 'disponivel' where numero in
    (select numero from public.vendas where teste and cancelada_em is null);
  update public.vendas set cancelada_em = now(), cancelada_por = v_admin,
    motivo_cancelamento = 'Registro de teste encerrado na liberação da campanha'
   where teste and cancelada_em is null;
  get diagnostics v_total = row_count;

  update public.configuracoes set modo = 'liberada', modalidade = btrim(p_modalidade),
    autorizacao = btrim(p_autorizacao), liberada_em = now(), liberada_por = v_admin, atualizado_em = now() where id;
  perform privado.auditar(v_admin, 'campanha_liberada', 'configuracao', null,
    jsonb_build_object('modalidade', btrim(p_modalidade), 'autorizacao', btrim(p_autorizacao), 'testes_cancelados', v_total));
  return v_total;
end $$;

create function public.admin_pausar_campanha(p_pausar boolean)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_admin uuid := privado.exigir_admin();
begin
  update public.configuracoes set modo = case when p_pausar then 'pausada' else 'liberada' end, atualizado_em = now()
   where modo = case when p_pausar then 'liberada' else 'pausada' end;
  if not found then raise exception 'SITUACAO_JA_APLICADA'; end if;
  perform privado.auditar(v_admin, case when p_pausar then 'campanha_pausada' else 'campanha_retomada' end, 'configuracao', null);
end $$;

create function public.admin_registrar_exportacao(p_relatorio text, p_linhas integer)
returns void language plpgsql security definer set search_path = ''
as $$ begin
  perform privado.auditar(privado.exigir_admin(), 'relatorio_exportado', 'relatorio', left(p_relatorio, 60),
    jsonb_build_object('linhas', p_linhas));
end $$;

-- ----------------------------------------------------- função do participante

create function public.registrar_venda(p_numero integer, p_nome text, p_telefone text, p_email text)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  v_part uuid := privado.meu_participante();
  v_status text; v_modo text; v_comprador uuid; v_venda uuid;
begin
  if v_part is null then raise exception 'SEM_PERMISSAO' using errcode = '42501'; end if;
  -- "for share" impede que a campanha mude de modo no meio do registro.
  select modo into v_modo from public.configuracoes for share;
  if v_modo = 'pausada' then raise exception 'CAMPANHA_PAUSADA'; end if;

  -- Mesma resposta para número inexistente ou de outra pessoa: não revela nada.
  select status into v_status from public.numeros where numero = p_numero and participante_id = v_part for update;
  if not found then raise exception 'NUMERO_NAO_PERTENCE'; end if;
  if v_status <> 'disponivel' then raise exception 'NUMERO_JA_VENDIDO'; end if;

  insert into public.compradores (participante_id, nome, telefone, email)
  values (v_part, btrim(p_nome), p_telefone, lower(btrim(p_email)))
  on conflict (participante_id, nome, telefone, email) do update set nome = excluded.nome
  returning id into v_comprador;

  insert into public.vendas (numero, participante_id, comprador_id, registrada_por, teste)
  values (p_numero, v_part, v_comprador, auth.uid(), v_modo = 'teste') returning id into v_venda;
  update public.numeros set status = 'vendido' where numero = p_numero;
  return v_venda;
end $$;

-- -------------------------- funções só do servidor (chave secreta) e públicas

create function public.servidor_consultar_convite(p_token_hash text)
returns table (situacao text, nome text)
language sql stable security definer set search_path = ''
as $$
  select case when c.usado_em is not null then 'usado'
              when c.revogado_em is not null or p.bloqueado then 'revogado'
              when c.expira_em <= now() then 'expirado'
              else 'valido' end,
         case when c.usado_em is null and c.revogado_em is null and not p.bloqueado and c.expira_em > now() then p.nome end
  from public.convites c join public.participantes p on p.id = c.participante_id
  where c.token_hash = p_token_hash
$$;

-- Vincula a conta recém-criada no Auth ao participante. O nome vem do cadastro.
create function public.servidor_ativar_convite(p_token_hash text, p_usuario_id uuid, p_email text)
returns void language plpgsql security definer set search_path = ''
as $$
declare c public.convites; p public.participantes;
begin
  select * into c from public.convites where token_hash = p_token_hash for update;
  if not found then raise exception 'CONVITE_INVALIDO'; end if;
  if c.usado_em is not null then raise exception 'CONVITE_USADO'; end if;
  if c.revogado_em is not null then raise exception 'CONVITE_REVOGADO'; end if;
  if c.expira_em <= now() then raise exception 'CONVITE_EXPIRADO'; end if;
  select * into p from public.participantes where id = c.participante_id for update;
  if p.bloqueado then raise exception 'CONVITE_REVOGADO'; end if;
  if p.usuario_id is not null then raise exception 'CONTA_JA_ATIVADA'; end if;

  insert into public.perfis (id, papel, nome) values (p_usuario_id, 'participante', p.nome);
  update public.participantes set usuario_id = p_usuario_id, email = lower(btrim(p_email)),
    ativado_em = now(), atualizado_em = now() where id = p.id;
  update public.convites set usado_em = now() where id = c.id;
  perform privado.auditar(p_usuario_id, 'conta_ativada', 'participante', p.id::text, jsonb_build_object('nome', p.nome));
end $$;

create function public.servidor_criar_admin(p_usuario_id uuid, p_nome text)
returns void language plpgsql security definer set search_path = ''
as $$ begin
  insert into public.perfis (id, papel, nome) values (p_usuario_id, 'admin', btrim(p_nome));
  perform privado.auditar(p_usuario_id, 'admin_criado', 'perfil', p_usuario_id::text, jsonb_build_object('nome', btrim(p_nome)));
end $$;

create function public.info_publica()
returns table (apresentacao text, data_texto text, local_texto text, contato_texto text, modo text)
language sql stable security definer set search_path = ''
as $$ select apresentacao, data_texto, local_texto, contato_texto, modo from public.configuracoes $$;

-- ----------------------------------------------------------------------- views
-- security_invoker: as views obedecem ao RLS de quem consulta.

create view public.vw_participantes with (security_invoker = true) as
select p.id, p.ordem, p.nome, p.telefone, p.email, p.data_nascimento, p.situacao, p.busca, p.criado_em, p.ativado_em,
       n.total, n.vendidos, n.total - n.vendidos as disponiveis,
       round(100.0 * n.vendidos / nullif(n.total, 0), 1)::float8 as percentual,
       case when n.vendidos = 0 then 'sem_vendas' when n.vendidos = n.total then 'concluido' else 'em_andamento' end as progresso,
       n.primeiro, n.ultimo
from public.participantes p
join lateral (
  select count(*)::int as total, count(*) filter (where status = 'vendido')::int as vendidos,
         min(numero) as primeiro, max(numero) as ultimo
  from public.numeros where participante_id = p.id) n on true;

create view public.vw_vendas with (security_invoker = true) as
select v.id, v.numero, v.participante_id, p.nome as participante, c.id as comprador_id, c.nome as comprador,
       c.telefone, c.email, c.busca || ' ' || public.normalizar(p.nome) as busca,
       v.vendida_em, v.teste, v.cancelada_em, v.motivo_cancelamento, a.nome as cancelada_por_nome,
       case when v.cancelada_em is null then 'ativa' else 'cancelada' end as situacao
from public.vendas v
join public.participantes p on p.id = v.participante_id
join public.compradores c on c.id = v.comprador_id
left join public.perfis a on a.id = v.cancelada_por;

create view public.vw_numeros with (security_invoker = true) as
select n.numero, n.status, n.participante_id, p.nome as participante, v.id as venda_id,
       v.comprador, v.telefone, v.email, v.vendida_em, v.teste
from public.numeros n
join public.participantes p on p.id = n.participante_id
left join public.vw_vendas v on v.numero = n.numero and v.situacao = 'ativa';

create view public.vw_compradores with (security_invoker = true) as
select c.id, c.nome, c.telefone, c.email, c.busca, c.participante_id, p.nome as participante, c.criado_em,
       array_agg(v.numero order by v.numero) as numeros, max(v.vendida_em) as ultima_compra
from public.compradores c
join public.participantes p on p.id = c.participante_id
join public.vendas v on v.comprador_id = c.id and v.cancelada_em is null
group by c.id, p.nome;

create view public.vw_vendas_por_dia with (security_invoker = true) as
select (vendida_em at time zone 'America/Sao_Paulo')::date as dia, count(*)::int as vendas
from public.vendas where cancelada_em is null group by 1;

create view public.vw_auditoria with (security_invoker = true) as
select a.id, a.ocorrido_em, a.acao, a.entidade, a.entidade_id, a.detalhes, f.nome as usuario
from public.auditoria a left join public.perfis f on f.id = a.usuario_id;

-- Indicadores numa só consulta, para o painel ser sempre consistente.
create function public.admin_indicadores() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$ begin
  perform privado.exigir_admin();
  return (
    with r as (
      select p.situacao, p.usuario_id, count(*) filter (where n.status = 'vendido') as vendidos, count(*) as total
      from public.participantes p join public.numeros n on n.participante_id = p.id group by p.id)
    select jsonb_build_object(
      'participantes', count(*),
      'ativadas', count(*) filter (where usuario_id is not null),
      'pendentes', count(*) filter (where usuario_id is null),
      'bloqueadas', count(*) filter (where situacao = 'bloqueado'),
      'distribuidos', coalesce(sum(total), 0),
      'vendidos', coalesce(sum(vendidos), 0),
      'disponiveis', coalesce(sum(total - vendidos), 0),
      'concluidos', count(*) filter (where vendidos = total),
      'com_disponiveis', count(*) filter (where vendidos < total),
      'sem_vendas', count(*) filter (where vendidos = 0))
    from r);
end $$;

-- ------------------------------------------------------------------------- RLS

alter table public.perfis        enable row level security;
alter table public.participantes enable row level security;
alter table public.convites      enable row level security;
alter table public.numeros       enable row level security;
alter table public.compradores   enable row level security;
alter table public.vendas        enable row level security;
alter table public.auditoria     enable row level security;
alter table public.configuracoes enable row level security;
alter table privado.numeracao    enable row level security;

create policy perfis_leitura on public.perfis for select to authenticated
  using (id = (select auth.uid()) or (select privado.eh_admin()));
create policy participantes_leitura on public.participantes for select to authenticated
  using ((select privado.eh_admin()) or id = (select privado.meu_participante()));
create policy numeros_leitura on public.numeros for select to authenticated
  using ((select privado.eh_admin()) or participante_id = (select privado.meu_participante()));
create policy compradores_leitura on public.compradores for select to authenticated
  using ((select privado.eh_admin()) or participante_id = (select privado.meu_participante()));
create policy vendas_leitura on public.vendas for select to authenticated
  using ((select privado.eh_admin()) or participante_id = (select privado.meu_participante()));
create policy convites_leitura on public.convites for select to authenticated using ((select privado.eh_admin()));
create policy auditoria_leitura on public.auditoria for select to authenticated using ((select privado.eh_admin()));
create policy configuracoes_leitura on public.configuracoes for select to authenticated using ((select privado.eh_admin()));
-- Não há políticas de insert/update/delete: escrita direta é sempre negada.

-- ----------------------------------------------------------------- privilégios
-- A plataforma concede tudo por padrão; aqui retiramos e liberamos só o necessário.

revoke all on all tables in schema public from public, anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
revoke all on all functions in schema privado from public, anon, authenticated;
revoke all on all sequences in schema public from public, anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on functions from public, anon, authenticated;

grant usage on schema public to anon, authenticated, service_role;
grant select on public.perfis, public.participantes, public.convites, public.numeros, public.compradores,
  public.vendas, public.auditoria, public.configuracoes, public.vw_participantes, public.vw_vendas,
  public.vw_numeros, public.vw_compradores, public.vw_vendas_por_dia, public.vw_auditoria to authenticated;

grant usage on schema privado to authenticated;
grant execute on function privado.eh_admin(), privado.meu_participante() to authenticated;
grant execute on function public.normalizar(text) to authenticated, service_role;

grant execute on function
  public.admin_cadastrar_participante(text, text, text, text, text, date, uuid, text),
  public.admin_editar_participante(uuid, text, text, text, text, text, date),
  public.admin_definir_bloqueio(uuid, boolean),
  public.admin_gerar_convite(uuid, uuid, text),
  public.admin_revogar_convite(uuid),
  public.admin_cancelar_venda(uuid, text),
  public.admin_salvar_configuracoes(text, text, text, text, integer),
  public.admin_liberar_campanha(text, text),
  public.admin_pausar_campanha(boolean),
  public.admin_registrar_exportacao(text, integer),
  public.admin_indicadores(),
  public.registrar_venda(integer, text, text, text)
to authenticated;

grant execute on function public.info_publica() to anon, authenticated;
grant execute on function
  public.servidor_consultar_convite(text),
  public.servidor_ativar_convite(text, uuid, text),
  public.servidor_criar_admin(uuid, text)
to service_role;
