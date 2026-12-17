-- Inscrições feitas pelo público. São apenas pedidos: números e convite só
-- existem depois que um administrador aprova.

create table public.inscricoes (
  id              uuid primary key default gen_random_uuid(),
  nome            text not null check (length(btrim(nome)) between 3 and 150),
  telefone        text not null check (telefone ~ '^[1-9][0-9]{9,10}$'),
  endereco        text not null check (length(btrim(endereco)) between 5 and 300),
  nome_pai        text not null check (length(btrim(nome_pai)) between 3 and 150),
  nome_mae        text not null check (length(btrim(nome_mae)) between 3 and 150),
  situacao        text not null default 'pendente' check (situacao in ('pendente', 'aprovada', 'recusada')),
  participante_id uuid unique references public.participantes (id) on delete restrict,
  criada_em       timestamptz not null default now(),
  decidida_em     timestamptz,
  decidida_por    uuid references public.perfis (id),
  check ((situacao = 'aprovada') = (participante_id is not null)),
  check ((situacao = 'pendente') = (decidida_em is null))
);
-- Enviar o mesmo pedido duas vezes não cria duas linhas.
create unique index inscricoes_uma_pendente
  on public.inscricoes (public.normalizar(nome), telefone) where situacao = 'pendente';
create index inscricoes_lista on public.inscricoes (situacao, criada_em);
create index inscricoes_decidida_por on public.inscricoes (decidida_por);

alter table public.inscricoes enable row level security;
create policy inscricoes_leitura on public.inscricoes for select to authenticated using ((select privado.eh_admin()));

-- Só o servidor chama, depois de validar o formulário. Pedido repetido é aceito
-- em silêncio, para não revelar quem já se inscreveu.
create function public.servidor_registrar_inscricao(
  p_nome text, p_telefone text, p_endereco text, p_nome_pai text, p_nome_mae text)
returns void language plpgsql security definer set search_path = ''
as $$ begin
  -- Freio contra envio automático em massa.
  if (select count(*) from public.inscricoes where criada_em > now() - interval '1 hour') >= 200 then
    raise exception 'INSCRICOES_LIMITE';
  end if;
  insert into public.inscricoes (nome, telefone, endereco, nome_pai, nome_mae)
  values (btrim(p_nome), p_telefone, btrim(p_endereco), btrim(p_nome_pai), btrim(p_nome_mae))
  on conflict (public.normalizar(nome), telefone) where situacao = 'pendente' do nothing;
end $$;

-- Cadastra o participante e encerra a inscrição na mesma transação.
create function public.admin_aprovar_inscricao(
  p_inscricao_id uuid, p_nome text, p_telefone text, p_endereco text, p_nome_pai text, p_nome_mae text,
  p_data_nascimento date, p_convite_id uuid, p_token_hash text)
returns table (participante_id uuid, primeiro_numero integer, ultimo_numero integer, convite_expira_em timestamptz)
language plpgsql security definer set search_path = ''
as $$
declare v_admin uuid := privado.exigir_admin(); v_situacao text; r record;
begin
  select i.situacao into v_situacao from public.inscricoes i where i.id = p_inscricao_id for update;
  if v_situacao is distinct from 'pendente' then raise exception 'INSCRICAO_NAO_PENDENTE'; end if;
  select * into r from public.admin_cadastrar_participante(
    p_nome, p_telefone, p_endereco, p_nome_pai, p_nome_mae, p_data_nascimento, p_convite_id, p_token_hash);
  update public.inscricoes i set situacao = 'aprovada', participante_id = r.participante_id,
    decidida_em = now(), decidida_por = v_admin where i.id = p_inscricao_id;
  return query select r.participante_id, r.primeiro_numero, r.ultimo_numero, r.convite_expira_em;
end $$;

create function public.admin_recusar_inscricao(p_inscricao_id uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_admin uuid := privado.exigir_admin(); v_nome text;
begin
  update public.inscricoes set situacao = 'recusada', decidida_em = now(), decidida_por = v_admin
   where id = p_inscricao_id and situacao = 'pendente' returning nome into v_nome;
  if not found then raise exception 'INSCRICAO_NAO_PENDENTE'; end if;
  perform privado.auditar(v_admin, 'inscricao_recusada', 'inscricao', p_inscricao_id::text, jsonb_build_object('nome', v_nome));
end $$;

revoke all on public.inscricoes from public, anon, authenticated;
grant select on public.inscricoes to authenticated;
revoke all on function
  public.servidor_registrar_inscricao(text, text, text, text, text),
  public.admin_aprovar_inscricao(uuid, text, text, text, text, text, date, uuid, text),
  public.admin_recusar_inscricao(uuid)
from public, anon, authenticated;
grant execute on function public.servidor_registrar_inscricao(text, text, text, text, text) to service_role;
grant execute on function
  public.admin_aprovar_inscricao(uuid, text, text, text, text, text, date, uuid, text),
  public.admin_recusar_inscricao(uuid)
to authenticated;
