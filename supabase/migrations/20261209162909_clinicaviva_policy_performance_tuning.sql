-- ClínicaViva: ajuste das políticas para evitar SELECT permissivo duplicado.
-- A leitura da equipe fica nas políticas *_read_staff; escritas estruturais são admin-only.

DROP POLICY IF EXISTS clinicaviva_clinica_admin_write ON public.clinica;
CREATE POLICY clinicaviva_clinica_admin_insert ON public.clinica
  FOR INSERT TO authenticated WITH CHECK (private.is_admin());
CREATE POLICY clinicaviva_clinica_admin_update ON public.clinica
  FOR UPDATE TO authenticated USING (private.is_admin()) WITH CHECK (private.is_admin());
CREATE POLICY clinicaviva_clinica_admin_delete ON public.clinica
  FOR DELETE TO authenticated USING (private.is_admin());

DROP POLICY IF EXISTS clinicaviva_medico_admin_write ON public.medico;
CREATE POLICY clinicaviva_medico_admin_insert ON public.medico
  FOR INSERT TO authenticated WITH CHECK (private.is_admin());
CREATE POLICY clinicaviva_medico_admin_update ON public.medico
  FOR UPDATE TO authenticated USING (private.is_admin()) WITH CHECK (private.is_admin());
CREATE POLICY clinicaviva_medico_admin_delete ON public.medico
  FOR DELETE TO authenticated USING (private.is_admin());

DROP POLICY IF EXISTS clinicaviva_especialidade_admin_write ON public.especialidade;
CREATE POLICY clinicaviva_especialidade_admin_insert ON public.especialidade
  FOR INSERT TO authenticated WITH CHECK (private.is_admin());
CREATE POLICY clinicaviva_especialidade_admin_update ON public.especialidade
  FOR UPDATE TO authenticated USING (private.is_admin()) WITH CHECK (private.is_admin());
CREATE POLICY clinicaviva_especialidade_admin_delete ON public.especialidade
  FOR DELETE TO authenticated USING (private.is_admin());

DROP POLICY IF EXISTS clinicaviva_medico_especialidade_admin_write ON public.medico_especialidade;
CREATE POLICY clinicaviva_medico_especialidade_admin_insert ON public.medico_especialidade
  FOR INSERT TO authenticated WITH CHECK (private.is_admin());
CREATE POLICY clinicaviva_medico_especialidade_admin_update ON public.medico_especialidade
  FOR UPDATE TO authenticated USING (private.is_admin()) WITH CHECK (private.is_admin());
CREATE POLICY clinicaviva_medico_especialidade_admin_delete ON public.medico_especialidade
  FOR DELETE TO authenticated USING (private.is_admin());
