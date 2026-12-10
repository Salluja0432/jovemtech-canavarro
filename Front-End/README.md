# Front-End — ClínicaViva

Interface web do sistema acadêmico ClínicaViva, desenvolvida para o curso Jovem Tech.

## Páginas

- `index.html` — apresentação pública da ClínicaViva.
- `cadastro.html` — exercício de formulário e validação local; não envia nem armazena dados.
- `login.html` — entrada da equipe via Supabase Auth.
- `paciente-login.html` — autenticação dos pacientes.
- `paciente.html` — área do paciente para consultar agendamentos e solicitar consultas.
- `painel.html` — cadastro de pacientes, agendamento e consulta de registros.
- `admin.html` — gestão de clínicas, médicos, especialidades e associações médico-especialidade.
- `styles.css` — estilos compartilhados.
- `script.js` — validação do formulário demonstrativo.
- `validation.js` — validações compartilhadas de CPF, CNPJ, CRM, telefone, nome e datas.
- `supabase.js` — cliente público do Supabase e verificação do perfil da sessão.
- `login.js`, `paciente-login.js`, `paciente.js`, `painel.js`, `admin.js` — lógica das respectivas áreas.

## Acesso e permissões

O login aceita usuários com `app_metadata.role` igual a `admin` ou `recepcao`. O perfil não é obtido de `user_metadata`, pois esses dados podem ser alterados pelo próprio usuário.

- **admin:** pode acessar a área administrativa e executar operações autorizadas pelas políticas RLS.
- **recepcao:** pode usar o painel de pacientes e consultas, mas não pode acessar a administração estrutural.

A área administrativa permite cadastrar, editar, consultar e excluir clínicas, médicos e especialidades, além de associar/desassociar médicos e especialidades. O frontend valida os dígitos verificadores de CPF/CNPJ, o formato CRM-UF-número, nomes e telefones antes do envio. Essas verificações evitam erros de digitação, mas não comprovam a identidade da pessoa nem a situação do registro profissional. O banco bloqueia exclusões que violem vínculos existentes. Na tabela de médicos, a Data API libera à equipe somente identificador, nome e CRM para leitura; CPF, telefone e e-mail não são expostos à recepção. A edição pela interface altera nome e CRM, enquanto os dados pessoais são omitidos das listagens.

A criação de usuários e a alteração de cargos não são disponibilizadas como cadastro público. A Edge Function de gerenciamento de cargos exige JWT de um administrador autenticado. Não coloque chaves secretas ou de serviço em arquivos desta pasta.

## Conexão

O arquivo `supabase.js` contém a URL do projeto e a publishable key, apropriada para uso no navegador. O controle de acesso depende conjuntamente do Supabase Auth, do claim `app_metadata.role`, dos grants e das políticas RLS no banco.

## Relação com as aulas

- **HTML semântico e acessibilidade:** idioma `pt-BR`, landmarks, hierarquia de títulos, link para pular ao conteúdo principal, rótulos associados aos campos e mensagens de status.
- **Formulários:** tipos de entrada e validação nativa por atributos HTML, complementada por JavaScript quando aplicável.
- **CSS:** folha externa, variáveis, Box Model, Flexbox, Grid e media queries mobile-first.
- **JavaScript:** módulos externos, funções, condições, manipulação do DOM, eventos e integração com serviço externo.

## Segurança e limites

Esta aplicação é acadêmica e deve utilizar exclusivamente dados fictícios. Não insira dados reais de pacientes, documentos, contatos ou informações clínicas. O projeto não é certificado para uso em produção.

O formulário `cadastro.html` é independente do backend e serve apenas como demonstração local. O painel interno é que utiliza Supabase Auth e o banco.

## Verificação

O código e as configurações principais do banco foram revisados. O usuário confirmou um cadastro de médico pela interface e a gravação correspondente foi conferida na tabela `medico`; o CRM desse registro de teste não segue o formato esperado, motivo pelo qual a validação foi reforçada. Uma solicitação de consulta do portal do paciente também foi conferida no banco. A responsividade das tabelas recebeu correção de CSS.

Ainda precisam de teste manual no navegador: edição e exclusão dos cadastros, vínculos médico-especialidade, fluxo completo da recepção, validação dos campos em tempo real, navegação por teclado/leitor de tela e visualização em larguras diferentes. As versões de execução foram sincronizadas para `gh-pages` em 10/12/2026. A conferência final em navegador após a publicação ainda precisa ser realizada.
