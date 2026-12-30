# Aula 04 — Nova anotação

**Pré-requisito:** aula 03.

## Prompt
Crie a tela `/anotacoes/nova` para cadastrar uma anotação, com imagem opcional.

## Tela
- Título (obrigatório, até 120 caracteres).
- Descrição (opcional, texto simples com quebras de linha, até 10.000 caracteres).
- Imagem (opcional), com prévia e botão para remover antes de salvar.
- Caixa "Marcar como concluída".
- Botões "Salvar" e "Cancelar".

## Regras
- A data é salva automaticamente pelo banco (`criadoEm`); a pessoa não a digita.
- Uma imagem por anotação: JPG, PNG ou WebP, até 5 MB. A API confere o tipo pelo
  conteúdo do arquivo, não pela extensão.
- Salve o arquivo em uma pasta local da API, fora do git, com nome gerado. No
  banco fica só o nome do arquivo.
- A imagem só abre para o dono da anotação, passando pelo Next.
- Se a gravação no banco falhar, apague o arquivo enviado.
- Depois de salvar, volte ao painel com a mensagem "Anotação criada".
- Se der erro, mantenha o que a pessoa digitou.

## Dados e API
- Novo campo opcional em `Anotacao`: `imagem`.
- `POST /anotacoes` (multipart) e `GET /anotacoes/:id/imagem`.
- O card do painel passa a mostrar a miniatura da imagem.

**Atenção:** Server Actions do Next aceitam 1 MB por padrão; ajuste o limite para
caber a imagem.

## Pronto quando
- [ ] Dá para criar anotação com e sem imagem, e ela aparece no topo do painel.
- [ ] Arquivo grande demais ou de outro tipo mostra um erro claro.
- [ ] Um teste prova que outra pessoa não consegue abrir a imagem.

**Fora de escopo:** várias imagens, texto formatado e salvamento enquanto digita.
