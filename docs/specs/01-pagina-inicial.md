# Aula 01 — Página inicial

**Pré-requisito:** projeto gerado com a skill `/criar-projeto`.

## Prompt
Crie a página inicial pública (`/`), visualmente parecida com
https://evernote.com/pt-br, responsiva e em português.

## Seções
1. **Cabeçalho:** logo, botão "Entrar" (`/entrar`) e botão "Cadastrar" (`/cadastro`).
2. **Destaque:** fundo creme, título "Seu segundo cérebro", texto "Lembre-se de
   tudo e encare qualquer projeto com suas notas, tarefas e agenda, tudo em um só
   lugar.", botão "Experimente grátis" (`/cadastro`) e link "Já possui uma conta?
   Faça login" (`/entrar`).
3. **Cards** "Aproveite ao máximo suas ideias — e seu tempo": Modelos, Cadernos,
   Pesquisar, Tarefas, Calendário e Web Clipper, cada um com ícone e uma frase.
4. **Recursos**, alternando texto e imagem: "Organize tudo o que você faz",
   "Encontre o que você precisa rapidamente", "Colabore sem esforço" e "Salve
   qualquer coisa, em qualquer formato".
5. **Rodapé** simples, com o aviso "Projeto didático, sem vínculo com o Evernote".

## Visual
Verde `#00a82d` como cor da marca, creme `#f9f6f2`, texto `#141414`, botões
pretos que ficam verdes no hover. Registre as cores como tokens no `globals.css`.

## Imagens
Baixe para `apps/web/public/images/` (não use as URLs direto na página):

- Logo: `https://evernote.com/_next/static/media/evernote-logo.86b04f42.svg`
- Ícones: `https://evernote.com/images/icons/v11/<nome>.svg`, com os nomes
  `template`, `notebook`, `search-yellow`, `check`, `calendar`, `web-clipper`
- Recursos: `https://images.prismic.io/evernote/<nome>.png`
  - Organizar: `aN_2N55xUNkB1dRV_feature-organize`
  - Pesquisar: `aONj4J5xUNkB1jZ9_feature-search`
  - Colaborar: `aN_2OJ5xUNkB1dRX_feature-share`
  - Capturar: `aN_2Np5xUNkB1dRU_feature-capture`

O destaque original é uma animação: use a imagem "Organizar" no lugar.

## Pronto quando
- [ ] A página lembra a original no celular e no desktop.
- [ ] Os botões levam a `/entrar` e `/cadastro` (as telas vêm na aula 02).
- [ ] Todas as imagens carregam da pasta local.

**Fora de escopo:** menus suspensos, planos, blog, troca de idioma e tema escuro.
