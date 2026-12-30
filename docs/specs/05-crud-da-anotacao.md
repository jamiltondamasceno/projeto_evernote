# Aula 05 — CRUD completo da anotação

**Pré-requisito:** aula 04.

## Prompt
Complete o CRUD: permita ver, editar, excluir e marcar a anotação como concluída.
Reaproveite o formulário da aula 04 na edição.

## Telas
- **`/anotacoes/[id]`:** título, descrição, imagem, datas de criação e de última
  edição, e as ações "Editar", "Excluir" e "Concluir".
- **`/anotacoes/[id]/editar`:** formulário preenchido, com opção de trocar ou
  remover a imagem.
- **Painel:** clicar no card abre a anotação. Uma caixa no card conclui ou reabre
  sem sair da lista. Concluída fica com o título riscado e o selo.

## Regras
- Excluir pede confirmação em um diálogo da própria tela, não no `confirm()` do
  navegador.
- A exclusão é soft delete: a anotação some de toda a aplicação, mas fica no banco.
- Concluir pode ser desfeito a qualquer momento.
- Ao trocar ou remover a imagem, apague o arquivo antigo só depois de gravar no
  banco.
- Anotação inexistente, excluída ou de outra pessoa: sempre 404.

## API
- `GET /anotacoes/:id`
- `PATCH /anotacoes/:id` (dados, imagem ou só `concluida`)
- `DELETE /anotacoes/:id`

## Pronto quando
- [ ] Ver, editar, excluir, concluir e reabrir funcionam e avisam o resultado.
- [ ] Testes provam o 404 ao ver, editar e excluir anotação de outra pessoa.
- [ ] Um teste E2E cobre criar → editar → concluir → excluir.

**Fora de escopo:** lixeira, restauração, histórico de versões e ações em lote.
