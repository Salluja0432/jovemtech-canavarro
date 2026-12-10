create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function private.clinicaviva_prepare_patient_signup()
returns trigger language plpgsql security definer
set search_path = pg_catalog, public
as $$
declare
  v_meta jsonb;
  v_name text;
  v_cpf text;
  v_phone text;
  v_birth text;
  v_sum integer;
  v_digit integer;
  i integer;
begin
  v_meta := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  if v_meta ->> 'clinicaviva_registration' is distinct from 'patient' then return new; end if;

  v_name := regexp_replace(trim(coalesce(v_meta ->> 'nome', '')), '\s+', ' ', 'g');
  v_cpf := regexp_replace(coalesce(v_meta ->> 'cpf', ''), '\D', '', 'g');
  v_phone := regexp_replace(coalesce(v_meta ->> 'telefone', ''), '\D', '', 'g');
  v_birth := coalesce(v_meta ->> 'nascimento', '');

  if length(v_name) > 150 or cardinality(regexp_split_to_array(v_name, '\s+')) < 2
     or v_name !~ '^[[:alpha:]][[:alpha:] ''’-]+$' then
    raise exception 'Nome completo inválido.' using errcode = '22023';
  end if;
  if length(v_cpf) <> 11 or v_cpf ~ '^([0-9])\1{10}$' then
    raise exception 'CPF inválido.' using errcode = '22023';
  end if;

  v_sum := 0;
  for i in 1..9 loop v_sum := v_sum + substring(v_cpf from i for 1)::integer * (11 - i); end loop;
  v_digit := (v_sum * 10) % 11;
  if v_digit = 10 then v_digit := 0; end if;
  if v_digit <> substring(v_cpf from 10 for 1)::integer then raise exception 'CPF inválido.' using errcode = '22023'; end if;

  v_sum := 0;
  for i in 1..10 loop v_sum := v_sum + substring(v_cpf from i for 1)::integer * (12 - i); end loop;
  v_digit := (v_sum * 10) % 11;
  if v_digit = 10 then v_digit := 0; end if;
  if v_digit <> substring(v_cpf from 11 for 1)::integer then raise exception 'CPF inválido.' using errcode = '22023'; end if;

  if length(v_phone) < 8 or length(v_phone) > 15 or v_phone ~ '^([0-9])\1+$' then
    raise exception 'Telefone inválido.' using errcode = '22023';
  end if;
  if v_birth !~ '^\d{4}-\d{2}-\d{2}$' or v_birth::date > current_date then
    raise exception 'Data de nascimento inválida.' using errcode = '22023';
  end if;
  if exists (select 1 from public.paciente p where p.cpf = v_cpf) then
    raise exception 'CPF já cadastrado. Procure a recepção para vincular a conta existente.' using errcode = '23505';
  end if;

  new.raw_app_meta_data := coalesce(new.raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('role', 'paciente');
  return new;
end;
$$;

create or replace function private.clinicaviva_create_patient_profile()
returns trigger language plpgsql security definer
set search_path = pg_catalog, public
as $$
declare v_meta jsonb;
begin
  v_meta := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  if v_meta ->> 'clinicaviva_registration' = 'patient' then
    insert into public.paciente (auth_user_id, cpf, nome, dt_nascimento, telefone, email)
    values (
      new.id,
      regexp_replace(coalesce(v_meta ->> 'cpf', ''), '\D', '', 'g'),
      regexp_replace(trim(coalesce(v_meta ->> 'nome', '')), '\s+', ' ', 'g'),
      (v_meta ->> 'nascimento')::date,
      nullif(trim(coalesce(v_meta ->> 'telefone', '')), ''),
      lower(new.email)
    );
  end if;
  return new;
end;
$$;

revoke all on function private.clinicaviva_prepare_patient_signup() from public, anon, authenticated;
revoke all on function private.clinicaviva_create_patient_profile() from public, anon, authenticated;

drop trigger if exists clinicaviva_prepare_patient_signup on auth.users;
create trigger clinicaviva_prepare_patient_signup before insert on auth.users
for each row execute function private.clinicaviva_prepare_patient_signup();

drop trigger if exists clinicaviva_create_patient_profile on auth.users;
create trigger clinicaviva_create_patient_profile after insert on auth.users
for each row execute function private.clinicaviva_create_patient_profile();