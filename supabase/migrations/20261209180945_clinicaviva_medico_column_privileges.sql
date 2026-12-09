-- ClínicaViva: restringe a leitura de dados pessoais dos médicos.
-- A recepção só precisa consultar nome e CRM para organizar agendamentos.
-- Escritas continuam protegidas pelas políticas RLS clinicaviva_medico_admin_*.

REVOKE ALL PRIVILEGES ON TABLE public.medico FROM authenticated;

GRANT SELECT (id_medico, nome, crm)
  ON TABLE public.medico TO authenticated;

GRANT INSERT (cpf, crm, nome, telefone, email, dt_nascimento)
  ON TABLE public.medico TO authenticated;

GRANT UPDATE (cpf, crm, nome, telefone, email, dt_nascimento)
  ON TABLE public.medico TO authenticated;

GRANT DELETE
  ON TABLE public.medico TO authenticated;
