-- ClínicaViva: portal autenticado do paciente com vínculo individual e RLS.
ALTER TABLE public.paciente
  ADD COLUMN auth_user_id uuid;

ALTER TABLE public.paciente
  ADD CONSTRAINT fk_paciente_auth_user
  FOREIGN KEY (auth_user_id) REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE UNIQUE INDEX uq_paciente_auth_user_id
  ON public.paciente(auth_user_id)
  WHERE auth_user_id IS NOT NULL;

CREATE OR REPLACE FUNCTION private.is_patient()
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path TO ''
AS $function$
  SELECT private.current_app_role() = 'paciente';
$function$;

REVOKE ALL ON FUNCTION private.is_patient() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.is_patient() TO authenticated;

GRANT SELECT (id_paciente, auth_user_id, cpf, nome, dt_nascimento, telefone, email, endereco)
  ON TABLE public.paciente TO authenticated;
GRANT INSERT (auth_user_id, cpf, nome, dt_nascimento, telefone, email, endereco)
  ON TABLE public.paciente TO authenticated;

GRANT SELECT (id_clinica, nome_fantasia, razao_social)
  ON TABLE public.clinica TO authenticated;
GRANT SELECT (id_medico, nome, crm)
  ON TABLE public.medico TO authenticated;
GRANT SELECT (id_especialidade, nome)
  ON TABLE public.especialidade TO authenticated;
GRANT SELECT (id_medico, id_especialidade)
  ON TABLE public.medico_especialidade TO authenticated;

CREATE POLICY clinicaviva_paciente_read_own
  ON public.paciente FOR SELECT TO authenticated
  USING (private.is_patient() AND auth_user_id = (SELECT auth.uid()));

CREATE POLICY clinicaviva_paciente_insert_own
  ON public.paciente FOR INSERT TO authenticated
  WITH CHECK (private.is_patient() AND auth_user_id = (SELECT auth.uid()));

CREATE POLICY clinicaviva_paciente_read_clinicas
  ON public.clinica FOR SELECT TO authenticated
  USING (private.is_patient());

CREATE POLICY clinicaviva_paciente_read_medicos
  ON public.medico FOR SELECT TO authenticated
  USING (private.is_patient());

CREATE POLICY clinicaviva_paciente_read_especialidades
  ON public.especialidade FOR SELECT TO authenticated
  USING (private.is_patient());

CREATE POLICY clinicaviva_paciente_read_medico_especialidade
  ON public.medico_especialidade FOR SELECT TO authenticated
  USING (private.is_patient());

CREATE POLICY clinicaviva_paciente_read_own_consultas
  ON public.consulta FOR SELECT TO authenticated
  USING (
    private.is_patient()
    AND id_paciente IN (
      SELECT p.id_paciente
      FROM public.paciente AS p
      WHERE p.auth_user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY clinicaviva_paciente_insert_own_consultas
  ON public.consulta FOR INSERT TO authenticated
  WITH CHECK (
    private.is_patient()
    AND id_paciente IN (
      SELECT p.id_paciente
      FROM public.paciente AS p
      WHERE p.auth_user_id = (SELECT auth.uid())
    )
  );
