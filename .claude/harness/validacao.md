# Harness de validação

Execute ao concluir cada tarefa, na raiz do projeto. Os comandos usam `pnpm`;
se o lockfile for de outro gerenciador, use o equivalente.

1. `pnpm lint`
2. `pnpm typecheck`
3. `pnpm test` (precisa do banco: `docker compose up -d --wait`)
4. `pnpm build`
5. `pnpm test:e2e`, só se a mudança toca rota da API ou tela

Se algo falhar: descubra a causa, corrija e rode tudo de novo. Nunca desative
teste ou regra de lint para passar.

A tarefa só está concluída com todos os passos aplicáveis OK. Se um script não
existir ou não puder rodar, diga qual foi pulado e por quê.
