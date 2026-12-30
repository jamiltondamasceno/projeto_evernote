---
paths:
  - "**/app/**/route.ts"
  - "**/*.{controller,dto,filter,pipe}.ts"
  - "**/{schemas,shared}/**/*.ts"
---

# API

- Validar com Zod toda entrada (body, params e query) antes da regra de
  negócio. Derivar o tipo com `z.infer`, nunca duplicá-lo à mão.
- Controller/route handler só valida, delega e responde; regra de negócio
  fica no service.
- Erro sempre no envelope `{ statusCode, code, message, details? }`, montado
  em um único ponto (filtro global). `code` é estável, em SCREAMING_SNAKE_CASE;
  `details` lista `{ path, message }` por campo inválido.
- Nunca expor stack trace ou erro do banco: erro desconhecido vira 500 genérico.
- Toda listagem é paginada e tem limite máximo.
- Retornar só os campos necessários, nunca a entidade inteira do banco.
