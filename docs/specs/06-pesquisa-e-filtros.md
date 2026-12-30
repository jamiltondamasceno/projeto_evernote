# Aula 06 — Pesquisa e filtros

**Pré-requisito:** aula 05.

## Prompt
Evolua a busca do painel para pesquisar em todo o texto da anotação e adicione o
filtro por situação.

## Tela
- Campo de busca com botão para limpar.
- Filtro com três opções: "Todas" (padrão), "Ativas" e "Concluídas".
- Quantidade de resultados e destaque do termo encontrado nos cards.
- Sem resultado: "Nenhuma anotação encontrada" e botão "Limpar filtros".

## Regras
- A busca procura no **título e na descrição**, sem diferenciar maiúsculas nem
  acentos ("reuniao" encontra "Reunião").
- Busca e filtro funcionam juntos. Ativa é a anotação não concluída.
- A busca acontece ao digitar, com espera de 300 ms.
- Busca e filtro ficam na URL (`?busca=reuniao&situacao=ativas`): recarregar ou
  compartilhar o link mantém o resultado.
- Mudar a busca ou o filtro volta para a primeira página.
- Ao concluir uma anotação com "Ativas" selecionado, ela sai da lista.
- Destaque o termo sem usar `dangerouslySetInnerHTML`.

## API
- `GET /anotacoes?busca=&situacao=todas|ativas|concluidas&pagina=`
- Para ignorar acentos, use a extensão `unaccent` do PostgreSQL, criada por
  migration. Se precisar de SQL direto, use só consulta parametrizada.

## Pronto quando
- [ ] Busca, filtro e os dois combinados trazem o resultado certo.
- [ ] Recarregar a página mantém a busca e o filtro.
- [ ] Testes cobrem acentos, combinação de filtros, situação inválida (400) e
      isolamento entre pessoas.

**Fora de escopo:** filtro por data, ordenação personalizada e buscas salvas.
