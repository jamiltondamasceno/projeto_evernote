import { Controller, type INestApplication, Get } from "@nestjs/common";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { createTestApp } from "./support/app.js";
import { TEST_USER_HEADER } from "./support/test-user.guard.js";

// Rota de teste SEM @Public(): prova que o guard global nega por padrão.
@Controller("probe")
class ProbeController {
  @Get()
  secret(): { ok: true } {
    return { ok: true };
  }
}

describe("Saúde e proteção padrão (e2e)", () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp({ controllers: [ProbeController] });
  });

  afterAll(async () => {
    await app.close();
  });

  it("GET /health responde 200 sem autenticação", async () => {
    await request(app.getHttpServer()).get("/health").expect(200, { status: "ok" });
  });

  it("aplica cabeçalhos de segurança", async () => {
    const res = await request(app.getHttpServer()).get("/health");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
  });

  it("corpo grande demais responde 413 no envelope de erro", async () => {
    const res = await request(app.getHttpServer())
      .post("/probe")
      .send({ texto: "x".repeat(200_000) })
      .expect(413);
    expect(res.body).toMatchObject({ statusCode: 413, code: "PAYLOAD_TOO_LARGE" });
  });

  it("corpo que não é JSON responde 400", async () => {
    const res = await request(app.getHttpServer()).post("/probe").set("content-type", "application/json").send("{x").expect(400);
    expect(res.body).toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("rota sem @Public() responde 401 no envelope de erro", async () => {
    const res = await request(app.getHttpServer()).get("/probe").expect(401);
    expect(res.body).toEqual({ statusCode: 401, code: "UNAUTHENTICATED", message: "Autenticação necessária" });
  });

  it("rota inexistente responde 404 no envelope de erro", async () => {
    const res = await request(app.getHttpServer()).get("/nao-existe").expect(404);
    expect(res.body).toMatchObject({ statusCode: 404, code: "NOT_FOUND" });
  });
});

describe("Usuário simulado nos testes (asUser)", () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp({ controllers: [ProbeController], asUser: true });
  });

  afterAll(async () => {
    await app.close();
  });

  it("com o cabeçalho de teste a rota protegida responde; sem ele, 401", async () => {
    await request(app.getHttpServer()).get("/probe").set(TEST_USER_HEADER, "pessoa-a").expect(200, { ok: true });
    await request(app.getHttpServer()).get("/probe").expect(401);
  });
});
