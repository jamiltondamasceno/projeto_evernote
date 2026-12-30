---
paths:
  - "**/*.{test,spec,int-spec,e2e-spec,e2e}.{ts,tsx}"
  - "**/{test,tests,e2e}/**"
---

# Testes

- Padrão AAA (Arrange, Act, Assert), com comentários marcando as seções em
  testes longos.
- Testar comportamento, não implementação. O nome diz o resultado esperado:
  `retorna erro quando o e-mail já existe`.
- Cobrir o caminho feliz, os erros e os limites. Todo bug corrigido ganha
  um teste que o reproduz.
- Testes independentes: cada um cria seus dados e não depende da ordem.
- Mockar só o que é externo (rede, e-mail, relógio), nunca o que está sob teste.
- Playwright: só fluxos críticos; localizar por `getByRole`/`getByLabel` e
  nunca usar `waitForTimeout`.
