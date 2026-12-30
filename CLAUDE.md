# CLAUDE.md

## Stack
- Monorepo: Turborepo + pnpm workspaces, TypeScript estrito
- Web: Next.js (App Router) + Tailwind CSS + shadcn/ui
- API: NestJS (REST)
- Banco: PostgreSQL (Docker) via Prisma ORM
- Validação: Zod
- Testes: Vitest, Supertest, MSW e Playwright

As versões exatas estão nos `package.json`.

## Estrutura
Se `apps/` ainda não existir, a base é gerada pela skill `/criar-projeto`.

| Caminho | Papel |
|---|---|
| `apps/web` | UI e BFF: o navegador fala só com o Next, que chama a API. |
| `apps/api` | API REST e regra de negócio. Toda rota é privada, salvo `@Public()`. |
| `packages/database` | `schema.prisma`, migrations, seed e client do Prisma. |
| `packages/shared` | Schemas Zod, tipos e utilitários usados por web e API. |
| `packages/eslint-config`, `packages/typescript-config` | Configuração compartilhada. |
| `docs/specs/` | Especificação de cada recurso, numerada na ordem de implementação. |

- Um app nunca importa outro app; `apps/web` nunca importa `@app/database`.
- Dependências internas usam `workspace:*`.

## Comandos (na raiz)
- `docker compose up -d --wait` — sobe o PostgreSQL
- `pnpm dev` · `pnpm build` · `pnpm lint` · `pnpm typecheck`
- `pnpm test` (unitário + integração) · `pnpm test:e2e`
- `pnpm db:migrate` seguido de `pnpm db:generate` — após mudar o schema
- `pnpm --filter @app/api <script>` — roda em um só pacote

## Specs
- Implemente uma spec por vez, na ordem. Leia o arquivo inteiro antes de começar.
- Não implemente o que está em "Fora de escopo".
- A spec termina quando todos os itens de "Pronto quando" foram verificados.

## Rules
Ficam em `.claude/rules/` e carregam sozinhas conforme o arquivo em edição:
- `api.md` — validação, camadas e formato de erro
- `banco-dados.md` — Prisma, migrations e soft delete
- `nomenclatura.md` — padrões de nomes
- `testes.md` — Vitest e Playwright
- `seguranca.md` — segredos, autorização e senhas (sempre ativa)

## Harness
Ao finalizar cada tarefa, execute `.claude/harness/validacao.md`.
