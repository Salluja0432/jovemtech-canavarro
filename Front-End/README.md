# Front-End — ClínicaViva

Interface demonstrativa do projeto de Sistema de Agendamento de Clínica, desenvolvida para o Módulo 5 — Front-End Web.

## Arquivos

- `index.html` — página inicial/apresentação da ClínicaViva.
- `cadastro.html` — formulário demonstrativo de cadastro de paciente.
- `styles.css` — estilos externos compartilhados pelas páginas.

## Como visualizar

Abra `index.html` em um navegador. Use o link “Cadastro demonstrativo” para acessar o formulário.

## Relação com o Banco de Dados

A interface foi baseada no modelo existente em [../Banco de Dados](../Banco%20de%20Dados/README.md). Os campos de paciente correspondem aos atributos documentados na tabela `paciente`: CPF, nome, data de nascimento, telefone, e-mail, endereço e sexo. O modelo também contempla clínicas, médicos, especialidades, consultas e contratos.

A página apresenta a estrutura conceitual do sistema, mas não implementa operações sobre o banco. Não há autenticação, integração com Supabase, gravação de cadastros, consulta de disponibilidade ou criação real de agendamentos.

## Acessibilidade e conteúdo estudado

- HTML em português (`lang="pt-BR"`) e estrutura semântica com `header`, `nav`, `main`, `section`, `article` e `footer`.
- Link para pular ao conteúdo principal e hierarquia de títulos.
- CSS externo, variáveis em `:root`, Box Model com `box-sizing: border-box`, Grid, Flexbox e media queries.
- Rótulos associados aos campos, textos de ajuda com `aria-describedby`, tipos de entrada e validações nativas HTML.
- Destaque de foco visível para navegação por teclado e contraste reforçado nos elementos principais.

## Limites da demonstração

O formulário não tem backend e não armazena dados. O teste do botão usa o comportamento GET do navegador: os valores preenchidos são acrescentados à URL, mas não são enviados a um servidor da aplicação. Utilize somente dados fictícios. O formulário não deve receber informações pessoais ou médicas reais.

Esta interface é uma etapa acadêmica de Front-End; não deve ser apresentada como sistema clínico pronto para uso.
