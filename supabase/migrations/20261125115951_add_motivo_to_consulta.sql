-- Adiciona a coluna opcional motivo à tabela consulta, sem alterar registros existentes.
ALTER TABLE public.consulta
ADD COLUMN IF NOT EXISTS motivo VARCHAR(255);
