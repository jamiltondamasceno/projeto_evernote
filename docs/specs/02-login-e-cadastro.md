# Aula 02 — Login e cadastro

**Pré-requisito:** aula 01.

## Prompt
Crie o cadastro e o login com e-mail e senha, da tela ao banco, e proteja a área
logada. Mantenha o visual da página inicial: logo e formulário centralizados.

## Telas
- **`/cadastro`:** nome, e-mail, senha e botão "Cadastrar". Link para o login.
- **`/entrar`:** e-mail, senha e botão "Entrar". Link para o cadastro.
- **`/anotacoes`:** por enquanto, só "Olá, <nome>" e o botão "Sair".

## Regras
- E-mail válido e único, sem diferenciar maiúsculas. Senha com 8 caracteres ou mais.
- Cadastrar já deixa a pessoa logada. Cadastro e login levam a `/anotacoes`.
- Login errado mostra sempre "E-mail ou senha inválidos", sem dizer qual falhou.
- Limite as tentativas de login e de cadastro.
- A API emite um token com validade de 7 dias; o Next o guarda em cookie
  `httpOnly`. O navegador nunca acessa o token.
- Troque o bloqueio do `AccessGuard` pela validação do token. Só cadastro, login
  e health são públicos.
- Sem sessão, `/anotacoes` leva a `/entrar`. Com sessão, `/entrar` e `/cadastro`
  levam a `/anotacoes`.

## Dados
`Usuario`: id, nome, email, senhaHash.

## Pronto quando
- [ ] Dá para cadastrar, sair e entrar de novo.
- [ ] Os erros aparecem no formulário, em português.
- [ ] Rota privada da API sem token responde 401.
- [ ] Um teste E2E cobre cadastro → sair → login.

**Fora de escopo:** login social, recuperação de senha e confirmação de e-mail.
