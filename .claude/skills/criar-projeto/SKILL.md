---
name: criar-projeto
description: Gera do zero um monólito completo e sem funcionalidades de negócio — monorepo Turborepo + pnpm com apps/web (Next.js + shadcn), apps/api (NestJS com guard global fail-closed, envelope de erro, validação Zod, health), packages database (Prisma 7), shared, eslint-config e typescript-config, Postgres em Docker e CLAUDE.md do projeto. Use uma única vez, numa pasta sem turbo.json. Não use para adicionar recursos a um projeto existente.
disable-model-invocation: true
---

# Criar projeto

Cria a base técnica do projeto. Tudo o que é **transversal** (estrutura, segurança padrão, validação, erros, testes) sai pronto e testado. Nenhum recurso de negócio (nem mesmo conta e acesso) é criado: eles são implementados depois, um por vez, a partir das specs em `docs/specs/`.

## O que é gerado

```
package.json, pnpm-workspace.yaml, turbo.json   scripts dev/build/lint/typecheck/test/test:e2e/db:*/security:audit
.gitignore, .nvmrc, docker-compose.yml          Postgres 16 (bancos <nome> e <nome>_test)
packages/typescript-config                      base, node-library, nestjs, nextjs
packages/eslint-config                          ./node e ./next (ESLint 9, flat config)
packages/shared (@app/shared)                   dates (períodos [from,to) no fuso escolhido), errors (envelope), money (opcional) + testes
packages/database (@app/database)               Prisma 7, prisma.config.ts, schema sem models, seed vazio, createPrismaClient
apps/api (@app/api)                             NestJS 12 ESM: env Zod, PrismaModule global, DomainError + filtro,
                                                validação Standard Schema, @Public/@CurrentUser, AccessGuard fail-closed,
                                                helmet, CORS, throttler, limite de corpo, log com redação,
                                                GET /health e /health/ready, configureApp, Vitest unit/int/e2e,
                                                test/support (setup-env, createTestApp, truncateAll, factories)
apps/web (@app/web)                             Next 16 (Cache Components), grupos (public)/(app), shadcn inicializado,
                                                lib/env.ts e lib/api/client.ts (server-only), CSP, IP via proxy, Vitest + MSW, Playwright
CLAUDE.md                                       instruções do projeto
(.claude/ já vem pronta: rules, skills e harness; o setup não a gera)
```

Os arquivos vêm de `templates/` (cópias reais, fáceis de revisar). O `setup.mjs` só copia, preenche as versões e roda os comandos.

## Antes de executar

0. A pasta `.claude/` do kit já está na raiz do projeto novo (é ela que traz esta skill). As **rules são fixas** e já vêm em `.claude/rules/`: o script não as gera nem as altera, e aborta se `.claude/rules/` não existir.
1. A pasta não pode ter `turbo.json`, `apps/` ou `packages/` (o script aborta).
2. `node -v` ≥ 24 e `pnpm -v` (se faltar: `corepack enable pnpm`). Docker é recomendado (sem ele os testes de integração com banco ficam como pendência).
3. As versões estão fixadas em `VERSIONS` no `setup.mjs`, com a data. Se a data tiver mais de 3 meses, consulte a documentação atual (context7) e o changelog antes de atualizar; mantenha juntos os pares indicados nos comentários. Use versões publicadas há pelo menos 7 dias (`minimumReleaseAge` no projeto gerado). Revise **todas** as linhas de `VERSIONS`, não só as que tiveram alerta: uma dependência direta esquecida com falha conhecida faz o projeto nascer reprovado no `security:audit`. Depois, rode `pnpm security:audit` e revise os `overrides` do `pnpm-workspace.yaml` (override não corrige dependência direta fixada: atualize a versão em `VERSIONS`).

## Antes de rodar: pergunte

Pergunte o que o usuário ainda não informou, de uma vez só:

1. Nome do projeto.
2. O produto em uma ou duas frases (quem usa e para quê).
3. O produto lida com dinheiro? (liga `--dinheiro`)
4. Fuso horário, se não for `America/Sao_Paulo`.

A porta padrão do Postgres é a 5432. Se estiver ocupada, o script aborta antes de gerar arquivos: rode de novo com `--porta-db <porta livre>`. Nunca pare o container de outro projeto.

## Como executar

Na pasta do projeto novo:

```bash
node "${CLAUDE_SKILL_DIR}/setup.mjs" --name <nome> --titulo "<título>" --descricao "<produto>" [--fuso <IANA>] [--porta-db <porta>] [--dinheiro]
```

O kit é todo em português: textos e mensagens saem em pt-BR e a moeda do módulo opcional é o real.

## Comportamento

- **Idempotente e seguro:** aborta se o projeto já existe; nunca sobrescreve arquivo (lista os mantidos no final). Não altera `.git/` nem `.claude/`; se já existirem `CLAUDE.md` ou arquivos em `docs/`, eles são mantidos.
- **Multiplataforma:** só APIs do Node; comandos externos são `pnpm` e, se existir, `docker compose`.
- **Validação final (falha ⇒ aborta):** `pnpm install`, `pnpm db:generate`, `docker compose up -d --wait`, `pnpm db:deploy` (desenvolvimento e teste), `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm --filter @app/api test:e2e`, `pnpm build`, instalação do Chromium e `pnpm --filter @app/web test:e2e`, `pnpm security:audit` (versão fixada com falha conhecida aborta a criação).
- Sem banco acessível, roda tudo menos os `*.int-spec.ts` e lista a pendência.

## Decisões embutidas (não mude sem revisar a rule correspondente)

- **Guard global fail-closed:** toda rota sem `@Public()` responde 401 até o recurso de conta e acesso trocar o bloqueio pela validação do token. Nunca troque por `return true`.
- **Erros:** services lançam subclasses de `NotFoundDomainError`, `ConflictDomainError` etc.; o `DomainExceptionFilter` monta `{ statusCode, code, message, details? }`; erro desconhecido vira 500 `INTERNAL_ERROR` sem detalhes.
- **Validação:** `StandardSchemaValidationPipe` nativo do Nest 12, global, com `exceptionFactory` que gera 400 `VALIDATION_ERROR` + `details`; schemas passados em `@Body({ schema })`, `@Query({ schema })`, `@Param("id", { schema })`.
- **Prisma lazy:** a api sobe e o `/health` responde sem banco; a conexão abre na primeira consulta.
- **BFF:** só `apps/web/lib/api/client.ts` (`server-only`) chama a api; `API_URL` nunca tem prefixo `NEXT_PUBLIC_`.
- **pnpm `allowBuilds`:** apenas `@prisma/engines`, `prisma` e `esbuild` executam scripts de instalação. Pacote novo que peça build deve ser revisado antes de liberar.
- **ESLint 9:** a linha 10 existe, mas os plugins usados pelo `eslint-config-next` ainda não a suportam (o aviso de "deprecated" na instalação é esperado).

## CLAUDE.md gerado

O `templates/root/CLAUDE.md` mantém a estrutura do `CLAUDE.md` de referência do kit e já sai com a stack, a estrutura de pastas (com os nomes dos bancos), os comandos, as variáveis de ambiente da base, as convenções, o fluxo de trabalho, a Definition of Done, o resumo de Git, os limites e uma nota sobre rules e skills (as rules carregam sozinhas pelo `paths`; o CLAUDE.md não repete a lista). Título, resumo, fuso e nomes dos bancos entram por placeholders; com `--dinheiro`, entra também a convenção de centavos.

O que é do projeto fica em blocos `[PREENCHER]` (visão de negócio, variáveis extras, regras de domínio, critério extra de pronto, paleta, rules próprias, dúvidas em aberto). O `setup.mjs` conta os marcadores e lista como pendência. Ao final, preencha **só** esses blocos com a pessoa, depois apague o comentário do topo e os marcadores. Não reescreva as seções prontas.

## Cores

Os templates trazem o tema neutro do shadcn de propósito. Se o usuário quiser uma paleta, registre a tabela na seção "Identidade visual" do `CLAUDE.md` e aplique-a em `apps/web/app/globals.css` (`:root`, `.dark` e `@theme inline`). Não invente cores.

## Depois de executar

1. Resolva as pendências que o script listou (`[PREENCHER]` de `CLAUDE.md`) com a pessoa. Depois, `git init` se preciso, primeiro commit na branch principal (`chore: estrutura inicial do projeto`) e `dev` criada a partir dela, se ainda não existir.
2. `pnpm dev` e confira `http://localhost:4000/health` e `http://localhost:3000`.
3. Escreva as specs em `docs/specs/` (`NN-<recurso>.md`), implemente uma por vez e siga o "Fluxo de trabalho" do `CLAUDE.md`.
