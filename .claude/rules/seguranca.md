# Segurança

- Segredos só em variáveis de ambiente: nunca no código, em logs ou em
  `NEXT_PUBLIC_*`. Variável nova entra no `.env.example` sem o valor real.
- Rota é privada por padrão; a autorização é verificada no backend, nunca só
  na UI.
- Toda consulta a dados de usuário filtra pelo dono, com o id vindo da
  sessão, nunca do body, params ou query.
- Senhas só com hash argon2 ou bcrypt. Nunca logar nem retornar senha, hash
  ou token.
- Nunca concatenar entrada do usuário em SQL (`$queryRawUnsafe`) nem usá-la
  em `dangerouslySetInnerHTML` sem sanitizar.
