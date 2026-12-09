-- ClínicaViva: impede pacientes de escolher status administrativo ou datas passadas.
ALTER POLICY clinicaviva_paciente_insert_own_consultas
ON public.consulta
WITH CHECK (
  private.is_patient()
  AND status = 'agendada'
  AND valor IS NULL
  AND observacoes IS NULL
  AND data_consulta >= CURRENT_DATE
  AND id_paciente IN (
    SELECT p.id_paciente
    FROM public.paciente AS p
    WHERE p.auth_user_id = (SELECT auth.uid())
  )
);
