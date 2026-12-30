# Aula 03 — Painel de anotações

**Pré-requisito:** aula 02.

## Prompt
Transforme `/anotacoes` no painel principal, inspirado no app do Evernote, com
busca e lista das anotações da pessoa logada.

## Tela
- **Barra lateral:** logo, botão verde "Nova anotação", item "Anotações", nome da
  pessoa e "Sair". No celular, vira um menu recolhido.
- **Área principal:** título "Anotações", quantidade, campo de busca e lista.
- **Card da anotação:** título, começo da descrição (2 linhas), data de criação
  e selo "Concluída" quando for o caso.
- **Estados:** carregando, erro, nenhuma anotação ("Crie sua primeira anotação")
  e busca sem resultado.

## Regras
- Cada pessoa vê só as próprias anotações, da mais recente para a mais antiga.
- Lista paginada: 20 por vez, com botão "Carregar mais".
- Nesta aula, a busca procura só no **título**, sem diferenciar maiúsculas.
- "Nova anotação" leva a `/anotacoes/nova` (a tela vem na aula 04).

## Dados e API
- `Anotacao`: id, usuarioId, titulo, descricao, concluida (padrão `false`).
- `GET /anotacoes?busca=&pagina=`
- Seed só para desenvolvimento: um usuário de teste e 25 anotações variadas.

## Pronto quando
- [ ] O painel lista as anotações do seed, e a busca por título funciona.
- [ ] Um teste prova que uma pessoa não vê as anotações de outra.
- [ ] Todos os estados da tela existem e funcionam no celular.

**Fora de escopo:** criar, editar, excluir, filtros, cadernos e etiquetas.
