import type { INestApplication, Type } from "@nestjs/common";
import { Test } from "@nestjs/testing";

import { AppModule } from "../../src/app.module.js";
import { configureApp } from "../../src/app.setup.js";
import { AccessGuard } from "../../src/common/auth/access.guard.js";
import { TestUserGuard } from "./test-user.guard.js";

/**
 * Sobe a aplicação completa com a mesma configuração do main.ts.
 * `asUser` troca o guard de acesso pelo TestUserGuard (usuário no cabeçalho x-test-user).
 * Para testar com usuário e token de verdade, prefira criarSessao (support/sessao.ts).
 */
export async function createTestApp(options: { controllers?: Type[]; asUser?: boolean } = {}): Promise<INestApplication> {
  const builder = Test.createTestingModule({
    imports: [AppModule],
    controllers: options.controllers ?? [],
  });
  if (options.asUser) builder.overrideProvider(AccessGuard).useClass(TestUserGuard);
  const moduleRef = await builder.compile();
  const app = configureApp(moduleRef.createNestApplication());
  await app.init();
  return app;
}
