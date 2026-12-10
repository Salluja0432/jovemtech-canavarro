-- ClínicaViva: autenticação e autorização do painel interno.
-- Aplicar sobre o schema existente; não recria nem apaga tabelas ou registros.
BEGIN;

CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA private TO authenticated;

CREATE OR REPLACE FUNCTION private.current_app_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '');
$$;

CREATE OR REPLACE FUNCTION private.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT private.current_app_role() = 'admin';
$$;

CREATE OR REPLACE FUNCTION private.is_reception()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT private.current_app_role() = 'recepcao';
$$;

CREATE OR REPLACE FUNCTION private.is_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT private.current_app_role() IN ('admin', 'recepcao');
$$;

GRANT EXECUTE ON FUNCTION private.current_app_role() TO authenticated;
GRANT EXECUTE ON FUNCTION private.is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION private.is_reception() TO authenticated;
GRANT EXECUTE ON FUNCTION private.is_staff() TO authenticated;

-- RLS obrigatório em todas as tabelas do domínio.
ALTER TABLE public.clinica ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.paciente ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medico ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.especialidade ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medico_especialidade ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consulta ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contrato ENABLE ROW LEVEL SECURITY;

-- Remove as políticas permissivas antigas que liberavam tudo a qualquer usuário autenticado.
DROP POLICY IF EXISTS "authenticated users can manage clinica" ON public.clinica;
DROP POLICY IF EXISTS "authenticated users can manage paciente" ON public.paciente;
DROP POLICY IF EXISTS "authenticated users can manage medico" ON public.medico;
DROP POLICY IF EXISTS "authenticated users can manage especialidade" ON public.especialidade;
DROP POLICY IF EXISTS "authenticated users can manage medico_especialidade" ON public.medico_especialidade;
DROP POLICY IF EXISTS "authenticated users can manage consulta" ON public.consulta;
DROP POLICY IF EXISTS "authenticated users can manage contrato" ON public.contrato;

-- Remove grants amplos e reatribui acesso somente a usuários autenticados.
REVOKE ALL ON TABLE
  public.clinica, public.paciente, public.medico, public.especialidade,
  public.medico_especialidade, public.consulta, public.contrato
FROM anon, authenticated;

GRANT USAGE ON SCHEMA public TO authenticated;

-- Dados de apoio: disponíveis somente após autenticação.
GRANT SELECT ON public.clinica, public.especialidade, public.medico_especialidade TO authenticated;
GRANT SELECT (id_medico, nome, crm) ON public.medico TO authenticated;

-- Operações de cadastro e agendamento, sempre filtradas pelas políticas RLS.
GRANT SELECT, INSERT, UPDATE, DELETE ON public.paciente, public.consulta TO authenticated;

-- Administração das tabelas estruturais e contratuais.
GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.clinica, public.medico, public.especialidade,
  public.medico_especialidade, public.contrato
TO authenticated;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Leitura dos dados básicos para a equipe autenticada.
CREATE POLICY clinicaviva_clinica_read_staff
ON public.clinica FOR SELECT TO authenticated
USING (private.is_staff());

CREATE POLICY clinicaviva_clinica_admin_write
ON public.clinica FOR ALL TO authenticated
USING (private.is_admin())
WITH CHECK (private.is_admin());

CREATE POLICY clinicaviva_paciente_staff
ON public.paciente FOR ALL TO authenticated
USING (private.is_staff())
WITH CHECK (private.is_staff());

CREATE POLICY clinicaviva_medico_read_staff
ON public.medico FOR SELECT TO authenticated
USING (private.is_staff());

CREATE POLICY clinicaviva_medico_admin_write
ON public.medico FOR ALL TO authenticated
USING (private.is_admin())
WITH CHECK (private.is_admin());

CREATE POLICY clinicaviva_especialidade_read_staff
ON public.especialidade FOR SELECT TO authenticated
USING (private.is_staff());

CREATE POLICY clinicaviva_especialidade_admin_write
ON public.especialidade FOR ALL TO authenticated
USING (private.is_admin())
WITH CHECK (private.is_admin());

CREATE POLICY clinicaviva_medico_especialidade_read_staff
ON public.medico_especialidade FOR SELECT TO authenticated
USING (private.is_staff());

CREATE POLICY clinicaviva_medico_especialidade_admin_write
ON public.medico_especialidade FOR ALL TO authenticated
USING (private.is_admin())
WITH CHECK (private.is_admin());

CREATE POLICY clinicaviva_consulta_staff
ON public.consulta FOR ALL TO authenticated
USING (private.is_staff())
WITH CHECK (private.is_staff());

CREATE POLICY clinicaviva_contrato_admin
ON public.contrato FOR ALL TO authenticated
USING (private.is_admin())
WITH CHECK (private.is_admin());

COMMIT;
