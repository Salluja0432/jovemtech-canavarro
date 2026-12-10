# ClínicaViva

Sistema acadêmico demonstrativo de organização de clínicas, médicos, pacientes e consultas, desenvolvido no contexto do curso Jovem Tech.

> **Importante:** a ClínicaViva é uma demonstração educacional. Utilize somente dados fictícios. Não é um sistema clínico certificado nem deve receber dados reais de pacientes.

## Estrutura do repositório

- `Front-End/` — páginas HTML, CSS e JavaScript do site.
- `Banco de Dados/` — documentação do modelo relacional desenvolvido para o curso.
- `supabase/migrations/` — scripts SQL versionados para estrutura e políticas do backend.

## Funcionalidades

### Área pública e exercício de formulários

- `Front-End/index.html` — apresentação da ClínicaViva.
- `Front-End/cadastro.html` — exercício de formulário com validação local em JavaScript.
- O formulário demonstrativo não grava nem envia dados ao Supabase.

### Área interna da equipe

- `Front-End/login.html` — autenticação por e-mail e senha com Supabase Auth.
- `Front-End/painel.html` — cadastro e listagem de pacientes; criação e listagem de consultas.
- Acesso limitado aos perfis `admin` e `recepcao`, definidos em `app_metadata.role`.
- A interface usa uma publishable key no navegador. Chaves secretas ou de serviço não devem ser incluídas no frontend.

### Área administrativa

- `Front-End/admin.html` — administração de clínicas, médicos e especialidades.
- Cadastro, consulta, edição e exclusão dos registros estruturais.
- Associação e desvinculação entre médicos e especialidades.
- Exclusões de registros referenciados por consultas, contratos ou associações são bloqueadas pelas restrições de chave estrangeira do banco.
- Criação de contas e atribuição de permissões não são abertas ao público; continuam sob controle administrativo do Supabase Auth.

## Backend e segurança

O backend utiliza Supabase Auth, PostgreSQL e Row Level Security (RLS). O projeto possui sete tabelas de domínio:

`clinica`, `paciente`, `medico`, `especialidade`, `medico_especialidade`, `consulta` e `contrato`.

Todas as sete tabelas têm RLS habilitado. As políticas usam funções do schema privado para distinguir os perfis:

- **admin:** acesso administrativo às tabelas estruturais e contratuais, além das operações de equipe.
- **recepcao:** leitura dos dados de referência e operações de cadastro/consulta de pacientes e agendamentos; sem administração estrutural ou acesso a contratos.

A restrição única de médico, data e horário impede que o mesmo médico tenha duas consultas no mesmo horário. As chaves estrangeiras protegem registros relacionados contra exclusão acidental. A tabela de médicos concede leitura à equipe somente para identificador, nome e CRM; dados como CPF, telefone e e-mail não são retornados à recepção pela Data API.

### Migrations versionadas

O diretório `supabase/migrations/` contém as sete migrations correspondentes ao histórico consultado no projeto Supabase:

- `20261124143612_create_clinic_booking_schema.sql`
- `20261125115951_add_motivo_to_consulta.sql`
- `20261209162826_clinicaviva_backend_security.sql`
- `20261209162909_clinicaviva_policy_performance_tuning.sql`
- `20261209180945_clinicaviva_medico_column_privileges.sql`
- `20261209184805_clinicaviva_patient_portal.sql`
- `20261209185357_clinicaviva_patient_booking_guardrails.sql`

Os nomes e versões foram alinhados ao histórico `supabase_migrations.schema_migrations` consultado no projeto remoto. As duas migrations iniciais foram recuperadas dos scripts SQL versionados em `Banco de Dados/`; a migration de motivo foi reduzida ao DDL, sem a consulta de conferência que pertence ao roteiro manual. Não execute `supabase db push` sem comparar novamente o histórico remoto e revisar as migrations no ambiente de destino.

### Edge Function de cargos

A função `clinicaviva-manage-staff-role` permite alterar `app_metadata.role` entre `admin` e `recepcao`, exigindo um JWT válido de um administrador já autenticado. O fluxo temporário de bootstrap foi removido depois da configuração inicial do administrador. A função não disponibiliza cadastro público nem expõe a chave privilegiada ao navegador.

## Como visualizar

Para visualizar localmente, abra `Front-End/index.html`. No GitHub Pages, o ponto de entrada publicado é `index.html` na raiz da branch `gh-pages`; os arquivos de execução da raiz são cópias sincronizadas de `Front-End/`. Para usar a área interna, configure o projeto Supabase e utilize uma conta provisionada com o perfil correto.

O desenvolvimento ocorre em `feat/clinicaviva-interface`. Em 10/12/2026, os arquivos da publicação e a pasta `Front-End/` em `gh-pages` foram sincronizados a partir dessa branch. A sincronização é manual, não automática.

## Estado de validação

- **Verificado no Supabase:** projeto ativo, sete tabelas com RLS, sete migrations registradas, perfil administrativo salvo em `app_metadata` e Edge Function ativa.
- **Informado pelo usuário:** login bem-sucedido na versão publicada.
- **Revisado no código:** autenticação, verificação de perfil, formulários, consultas ao banco, validações de entrada e interface administrativa.
- **Verificado no banco durante os testes:** uma consulta solicitada pelo portal do paciente foi persistida; um médico cadastrado pela interface administrativa também apareceu na tabela `medico`. O registro de teste do médico possui CRM fora do formato esperado e foi mantido sem alteração; a nova validação evita repetir esse erro em cadastros futuros.
- **Ainda requer teste manual:** edição e exclusão de clínicas, médicos e especialidades; vínculos médico-especialidade; fluxo completo com perfil `recepcao`; navegação por teclado/leitor de tela; e conferência visual em diferentes larguras de tela. As correções responsivas e as novas validações foram publicadas em 10/12/2026, mas a conferência final em navegador após a publicação ainda está pendente.

O Security Advisor ainda sinaliza a proteção contra senhas vazadas como desabilitada. A documentação do Supabase informa que essa opção está disponível no plano Pro ou superior; o projeto está no plano Free, então a opção não foi habilitada. Consulte [Password security](https://supabase.com/docs/guides/auth/password-security).

A presença de código ou políticas não substitui os testes operacionais. Não utilize dados pessoais ou clínicos reais.
