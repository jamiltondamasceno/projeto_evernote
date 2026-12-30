// Carregado antes de cada arquivo de teste: aponta a api para o banco de teste.
import "reflect-metadata";

process.env.NODE_ENV = "test";
process.env.DATABASE_URL =
  process.env.DATABASE_URL_TEST ?? "postgresql://app:app@localhost:5433/projeto_evernote_test";
// `??=` só é seguro para variável cujo valor nenhum teste compara. Valor que o teste
// assume (banco, URLs fixas) é atribuído sem `??=`: o ambiente pode definir as mesmas variáveis.
process.env.JWT_SECRET = "segredo-usado-somente-nos-testes-da-api";
process.env.WEB_ORIGIN ??= "http://localhost:3000";
