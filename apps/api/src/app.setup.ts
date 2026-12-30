import type { INestApplication } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { NestExpressApplication } from "@nestjs/platform-express";
import helmet from "helmet";

import { createValidationPipe } from "./common/validation/validation.pipe.js";
import type { Env } from "./config/env.js";

// Configuração global compartilhada por main.ts e pelos testes e2e.
export function configureApp(app: INestApplication): INestApplication {
  const config = app.get(ConfigService<Env, true>);
  // O Next (BFF) repassa o IP do cliente em X-Forwarded-For; só se confia nele
  // quando a conexão vem da própria máquina ou da rede interna.
  (app as NestExpressApplication).set("trust proxy", "loopback, linklocal, uniquelocal");
  app.use(helmet());
  (app as NestExpressApplication).useBodyParser("json", { limit: "100kb" });
  app.enableCors({ origin: config.get("WEB_ORIGIN", { infer: true }), credentials: true });
  app.useGlobalPipes(createValidationPipe());
  app.enableShutdownHooks();
  return app;
}
