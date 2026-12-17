-- A API do Supabase carrega a extensão safeupdate, que recusa UPDATE e DELETE sem WHERE,
-- inclusive dentro de funções. Única mudança: "where id" ao atualizar privado.numeracao.
create or replace function public.admin_cadastrar_participante(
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

  update privado.numeracao set ultimo_numero = v_ini + 69, ultima_ordem = v_ordem where id;

  v_expira := privado.novo_convite(v_id, p_convite_id, p_token_hash, v_admin);
  perform privado.auditar(v_admin, 'participante_cadastrado', 'participante', v_id::text,
    jsonb_build_object('nome', btrim(p_nome), 'numeros', format('%s a %s', v_ini, v_ini + 69)));

  return query select v_id, v_ini, v_ini + 69, v_expira;
end $$;
