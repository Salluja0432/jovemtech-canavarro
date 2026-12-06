# Front-End — ClínicaViva

Interface demonstrativa do projeto de Sistema de Agendamento de Clínica, desenvolvida para o Módulo 5 — Front-End Web.

## Arquivos

- `index.html` — página inicial/apresentação da ClínicaViva.
- `cadastro.html` — formulário demonstrativo de cadastro de paciente.
- `styles.css` — estilos externos compartilhados pelas páginas.

## Como visualizar

Mantenha os três arquivos na mesma pasta e abra `index.html` em um navegador. Use o link “Cadastro demonstrativo” para acessar o formulário.

## Relação com o Banco de Dados

A interface foi baseada no modelo existente em [../Banco de Dados](../Banco%20de%20Dados/README.md). Os campos de paciente apresentados no formulário correspondem aos atributos cadastrais documentados na tabela `paciente`: CPF, nome, data de nascimento, telefone, e-mail, endereço e sexo.

O modelo também contempla clínicas, médicos, especialidades, consultas e contratos. A interface apresenta essas áreas conceitualmente, mas não implementa operações sobre o banco. Não há autenticação, integração com Supabase, gravação de cadastros, consulta de disponibilidade ou criação real de agendamentos.

## Relação com as aulas do Módulo 5

- **Aula 1 — HTML semântico e acessibilidade:** `lang="pt-BR"`, estrutura semântica com `header`, `nav`, `main`, `section`, `article` e `footer`, link para pular ao conteúdo principal e hierarquia de títulos.
- **Aula 2 — Formulários:** o arquivo `cadastro.html` é a demonstração de formulário de registro de paciente. Possui labels associados, atributos `name`, diferentes tipos de entrada, validação nativa e um exemplo estático de mensagem de erro acessível.
- **Aula 3 — CSS:** CSS externo, variáveis em `:root`, Box Model com `box-sizing: border-box`, Grid, Flexbox e media queries.

## Acessibilidade implementada

- Rótulos associados aos campos e instruções relacionadas por `aria-describedby`.
- Exemplo didático de campo inválido com `aria-invalid="true"` e mensagem identificada por `aria-describedby`.
- Destaque de foco visível para links, botões e campos.
- Contraste reforçado nas combinações principais de texto, fundo, bordas e foco.
- Layout adaptável por media queries.

A presença desses recursos no código não substitui testes práticos com teclado, leitor de tela, navegador e ferramentas de validação.

## Limites e segurança da demonstração

O formulário utiliza `method="post"` para que os valores não sejam colocados na URL. Entretanto, POST não é uma garantia de segurança ou privacidade. Quando a página é servida por um servidor, a submissão é enviada ao endereço configurado em `action`. Este projeto não possui backend para processar ou armazenar cadastros; por isso, utilize somente dados fictícios e não insira informações pessoais ou médicas reais.

A validação de CPF verifica apenas o formato de 11 dígitos, não os dígitos verificadores. O formulário não implementa validação dinâmica personalizada.

Esta interface é uma etapa acadêmica de Front-End; não deve ser apresentada como sistema clínico pronto para uso.
