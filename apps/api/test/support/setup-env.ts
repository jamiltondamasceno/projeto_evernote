// Carregado antes de cada arquivo de teste: aponta a api para o banco de teste.
import "reflect-metadata";

import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterAll } from "vitest";

process.env.NODE_ENV = "test";
process.env.DATABASE_URL =
  process.env.DATABASE_URL_TEST ?? "postgresql://app:app@localhost:5433/projeto_evernote_test";
// `??=` só é seguro para variável cujo valor nenhum teste compara. Valor que o teste
// assume (banco, URLs fixas) é atribuído sem `??=`: o ambiente pode definir as mesmas variáveis.
process.env.JWT_SECRET = "segredo-usado-somente-nos-testes-da-api";
process.env.WEB_ORIGIN ??= "http://localhost:3000";

// Cada arquivo de teste grava imagens em uma pasta temporária só dele, apagada no fim.
const pastaImagens = mkdtempSync(path.join(tmpdir(), "projeto-evernote-imagens-"));
process.env.PASTA_IMAGENS = pastaImagens;
afterAll(() => rmSync(pastaImagens, { recursive: true, force: true }));
