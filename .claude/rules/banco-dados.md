---
paths:
  - "**/prisma/**"
  - "**/*.sql"
  - "**/*.{service,repository}.ts"
---

# Banco de dados

- Toda tabela tem `criadoEm` e `atualizadoEm`.
- Nunca usar DELETE direto: soft delete com `deletadoEm`, e toda leitura
  filtra `deletadoEm: null`.
- Mudança de schema só via migration. Nunca editar migration já aplicada;
  criar uma nova.
- Criar índice para chaves estrangeiras e campos usados em filtro ou
  ordenação (o PostgreSQL não indexa FK sozinho).
- Escritas que dependem umas das outras vão em `$transaction`.
- Evitar N+1: usar `select`/`include`, nunca query dentro de loop.
