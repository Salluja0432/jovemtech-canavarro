# Front-End — ClínicaViva

Interface demonstrativa do projeto de Sistema de Agendamento de Clínica, desenvolvida para o Módulo 5 — Front-End Web.

## Arquivos

- `index.html` — página inicial/apresentação da ClínicaViva.
- `cadastro.html` — formulário demonstrativo de cadastro de paciente.
- `styles.css` — estilos externos compartilhados pelas páginas.
- `script.js` — validação demonstrativa dos campos do formulário.

## Como visualizar

Os arquivos da interface ficam na pasta `Front-End/`. Abra `Front-End/index.html` em um navegador e use o link “Cadastro” para acessar o formulário. O JavaScript é carregado por `Front-End/cadastro.html` com o atributo `defer`.

## Relação com o Banco de Dados

A interface foi baseada no modelo existente em [Banco de Dados](Banco%20de%20Dados/README.md). Os campos de paciente apresentados no formulário correspondem a atributos cadastrais documentados na tabela `paciente`.

O modelo também contempla clínicas, médicos, especialidades, consultas e contratos. A interface apresenta essas áreas conceitualmente, mas não implementa operações sobre o banco. Não há autenticação, integração com Supabase, gravação de cadastros, consulta de disponibilidade ou criação real de agendamentos.

## Relação com as aulas

- **Módulo 5, Aula 1 — HTML semântico e acessibilidade:** `lang="pt-BR"`, estrutura semântica, link para pular ao conteúdo principal, hierarquia de títulos, associação entre rótulos e campos e mensagens acessíveis.
- **Módulo 5, Aula 2 — Formulários:** cinco campos com `label` e `name`, diferentes tipos de entrada, atributos de validação nativa (`required`, `minlength`, `maxlength`, `pattern` e `type`) e mensagens de erro associadas aos campos.
- **Módulo 5, Aula 3 — CSS:** CSS externo, variáveis em `:root`, Box Model com `box-sizing: border-box`, organização de classes com convenção BEM, Grid, Flexbox e media queries.
- **Módulo 5, Aula 4 — Layout responsivo:** abordagem mobile-first, composição com Flexbox e Grid e expansão do layout por breakpoints.
- **JavaScript:** arquivo externo `script.js` com funções, condições, seleção de elementos do HTML e eventos para validar os campos e apresentar mensagens.

## Como funciona a validação

A validação é demonstrativa e ocorre no navegador. O formulário mantém a validação nativa do HTML ativa e complementa as verificações com JavaScript:

- **Nome:** exige pelo menos duas partes (nome e sobrenome), com letras em cada parte; aceita acentos, hífen e apóstrofo.
- **Data de nascimento:** campo obrigatório com seletor de data do navegador; datas futuras são rejeitadas pela validação JavaScript.
- **CPF:** exige 11 dígitos, rejeita sequências com todos os números iguais e calcula os dois dígitos verificadores. Isso verifica a consistência matemática, não a existência do documento nem a identidade do titular.
- **Telefone:** aceita de 8 a 15 dígitos, com espaços, parênteses, + ou - para formatação, e rejeita telefone composto pelo mesmo dígito repetido.
- **E-mail:** verifica o formato e exige domínio com extensão. Não confirma se a caixa postal existe ou se pertence ao usuário.

O JavaScript apresenta mensagens junto aos campos inválidos, atualiza `aria-invalid` e direciona o foco para o primeiro campo inválido quando a validação personalizada é executada. As mensagens são associadas aos respectivos campos por `aria-describedby`. O navegador também aplica suas restrições nativas antes de permitir o evento de envio.

## Responsividade

O CSS começa pelo layout de uma coluna para telas pequenas e amplia a composição em breakpoints de 520px, 760px e 960px. Os slides da Aula 4 sugerem conferir a interface em larguras de referência como 360px, 768px e 1280px. A existência das media queries não comprova, por si só, que a página foi testada visualmente nessas larguras.

## Limites e segurança da demonstração

Com JavaScript habilitado, o evento de envio válido é interceptado por `preventDefault()`, então a demonstração não envia nem armazena cadastros. O formulário não possui backend. Se o JavaScript estiver desabilitado ou falhar, não use dados reais: o navegador poderá tentar enviar o formulário pela configuração HTML. Utilize exclusivamente dados fictícios. Esta interface é uma etapa acadêmica de Front-End e não deve ser apresentada como sistema clínico pronto para uso.

A presença desses recursos no código não substitui testes práticos com teclado, leitor de tela, navegador e ferramentas de validação. O comportamento visual em diferentes larguras ainda precisa ser conferido em navegador.


## Backend da ClínicaViva

A interface interna usa o projeto Supabase `clinica-agendamento-curso` (PostgreSQL 17, região `sa-east-1`). O backend usa Supabase Auth e a API de dados do PostgreSQL, com Row Level Security (RLS).

### Funcionalidades implementadas

- `Front-End/login.html` e `login.js`: autenticação por e-mail e senha.
- `Front-End/painel.html` e `painel.js`: cadastro de pacientes, criação de consultas e listagem dos registros.
- `Front-End/supabase.js`: cliente do Supabase com URL e publishable key. A chave privilegiada (`service_role`/secret) não é usada no navegador.
- `supabase/migrations/20261209000100_clinicaviva_backend_security.sql`: remove as políticas antigas que davam acesso irrestrito a qualquer usuário autenticado e aplica permissões por perfil.

### Perfis e provisionamento

O painel aceita somente usuários cujo `app_metadata.role` seja `admin` ou `recepcao`. Esse valor deve ser definido por um administrador no Supabase Auth; não é lido de `user_metadata` e não pode ser escolhido pelo usuário no formulário. Não há cadastro público de contas.

- `admin`: acesso de leitura e escrita às sete tabelas.
- `recepcao`: leitura das informações de referência e cadastro/consulta de pacientes e agendamentos; sem acesso aos contratos nem à administração estrutural.

Crie os usuários em **Supabase Dashboard → Authentication → Users** e defina em **App Metadata** o JSON `{"role":"admin"}` ou `{"role":"recepcao"}`. Não atribua esses perfis por User Metadata. Aplique a migration antes de usar o painel.

### Segurança e limites

- Todas as sete tabelas mantêm os registros existentes e ficam com RLS habilitado.
- Somente usuários autenticados com perfil permitido recebem acesso; acesso anônimo é revogado.
- A regra única de médico/data/horário continua sendo aplicada pelo PostgreSQL e impede conflito de agenda.
- A tela `cadastro.html` permanece como exercício local de validação do formulário; o cadastro persistente é feito pelo painel autenticado.
- O projeto é acadêmico e usa dados fictícios. Não utilize dados reais de pacientes nem o apresente como sistema clínico pronto para produção.
- O backend só estará operacional depois que a migration estiver aplicada, o projeto Supabase estiver ativo e ao menos uma conta de equipe estiver provisionada.
