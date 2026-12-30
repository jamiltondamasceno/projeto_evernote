---
paths:
  - "**/*.{ts,tsx}"
---

# Nomenclatura

| Item | Padrão | Exemplo |
|---|---|---|
| Variável, função | camelCase | `valorTotal`, `calcularTotal()` |
| Booleano (variável ou função) | prefixo `is`, `tem` ou `pode` | `isValido`, `temPermissao`, `podeExcluir` |
| Componente React | PascalCase, substantivo; arquivo com o mesmo nome | `UsuarioForm.tsx` |
| Classe, tipo, interface | PascalCase, sem prefixo `I` nem sufixo `Type` | `Usuario` |
| Constante global fixa | SCREAMING_SNAKE_CASE | `LIMITE_MAXIMO_ITENS` |
| Demais arquivos | kebab-case | `formatar-data.ts` |

- Nomes de domínio em português, sem abreviações: `usuario`, nunca `usr`.
- Nomes exigidos pelo framework prevalecem: `page.tsx`, `route.ts`,
  `usuario.service.ts`.
