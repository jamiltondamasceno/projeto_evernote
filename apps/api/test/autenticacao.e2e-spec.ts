import { randomUUID } from "node:crypto";

import { VALIDADE_TOKEN_SEGUNDOS } from "@app/shared";
import type { INestApplication } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { LIMITE_TENTATIVAS } from "../src/autenticacao/autenticacao.controller.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { createTestApp } from "./support/app.js";
import { criarUsuario, SENHA_PADRAO } from "./support/factories/index.js";
import { criarSessao, jwtDaAplicacao } from "./support/sessao.js";

const CREDENCIAIS_INVALIDAS = {
  statusCode: 401,
  code: "CREDENCIAIS_INVALIDAS",
  message: "E-mail ou senha inválidos",
};
const NAO_AUTENTICADO = { statusCode: 401, code: "UNAUTHENTICATED", message: "Autenticação necessária" };

describe("Autenticação (e2e)", () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let ultimoIp = 0;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await app.close();
  });

  const novoEmail = () => `pessoa-${randomUUID()}@exemplo.com`;
  // Cada chamada vem de um IP próprio, como o BFF repassa, para o limite de um teste não afetar outro.
  const novoIp = () => `203.0.113.${++ultimoIp}`;
  const enviar = (rota: "cadastro" | "login", corpo: object, ip = novoIp()) =>
    request(app.getHttpServer()).post(`/autenticacao/${rota}`).set("x-forwarded-for", ip).send(corpo);
  const buscarUsuario = (token: string) =>
    request(app.getHttpServer()).get("/autenticacao/usuario").auth(token, { type: "bearer" });

  describe("POST /autenticacao/cadastro", () => {
    it("cria a conta e devolve um token que já dá acesso", async () => {
      const email = novoEmail();
      const res = await enviar("cadastro", { nome: "Ana", email, senha: "12345678" }).expect(201);

      expect(Object.keys(res.body)).toEqual(["token"]);
      await buscarUsuario(res.body.token).expect(200, { nome: "Ana" });
    });

    it("guarda a senha só como hash argon2id", async () => {
      const email = novoEmail();
      await enviar("cadastro", { nome: "Ana", email, senha: "12345678" }).expect(201);

      const usuario = await prisma.usuario.findFirstOrThrow({ where: { email, deletadoEm: null } });
      expect(usuario.senhaHash).toMatch(/^\$argon2id\$/);
    });

    it("emite token com validade de 7 dias e só com o id da pessoa", async () => {
      const res = await enviar("cadastro", { nome: "Ana", email: novoEmail(), senha: "12345678" }).expect(201);

      const { sub, iat, exp, ...resto } = jwtDaAplicacao(app).decode(res.body.token);
      expect(sub).toEqual(expect.any(String));
      expect(exp - iat).toBe(VALIDADE_TOKEN_SEGUNDOS);
      expect(resto).toEqual({});
    });

    it("recusa e-mail já cadastrado, sem diferenciar maiúsculas", async () => {
      const { email } = await criarUsuario(prisma);
      const res = await enviar("cadastro", { nome: "Ana", email: email.toUpperCase(), senha: "12345678" }).expect(409);

      expect(res.body).toEqual({
        statusCode: 409,
        code: "EMAIL_JA_CADASTRADO",
        message: "Este e-mail já está cadastrado",
        details: [{ path: "email", message: "Este e-mail já está cadastrado" }],
      });
    });

    it("aceita só um de dois cadastros simultâneos com o mesmo e-mail", async () => {
      const dados = { nome: "Ana", email: novoEmail(), senha: "12345678" };
      const respostas = await Promise.all([enviar("cadastro", dados), enviar("cadastro", dados)]);
      expect(respostas.map((r) => r.status).sort()).toEqual([201, 409]);
    });

    it("aponta cada campo inválido em português", async () => {
      const res = await enviar("cadastro", { nome: "", email: "ana", senha: "1234567" }).expect(400);
      expect(res.body).toMatchObject({
        code: "VALIDATION_ERROR",
        details: [
          { path: "nome", message: "Informe seu nome" },
          { path: "email", message: "Informe um e-mail válido" },
          { path: "senha", message: "A senha precisa ter 8 caracteres ou mais" },
        ],
      });
    });
  });

  describe("POST /autenticacao/login", () => {
    it("entra com e-mail em qualquer caixa e a senha certa", async () => {
      const { email, nome } = await criarUsuario(prisma);
      const res = await enviar("login", { email: ` ${email.toUpperCase()} `, senha: SENHA_PADRAO }).expect(200);
      await buscarUsuario(res.body.token).expect(200, { nome });
    });

    it("responde o mesmo erro para e-mail inexistente, senha errada e conta excluída", async () => {
      const ativo = await criarUsuario(prisma);
      const excluido = await criarUsuario(prisma, { deletadoEm: new Date() });

      await enviar("login", { email: novoEmail(), senha: SENHA_PADRAO }).expect(401, CREDENCIAIS_INVALIDAS);
      await enviar("login", { email: ativo.email, senha: "senha-errada" }).expect(401, CREDENCIAIS_INVALIDAS);
      await enviar("login", { email: excluido.email, senha: SENHA_PADRAO }).expect(401, CREDENCIAIS_INVALIDAS);
    });
  });

  describe("limite de tentativas", () => {
    it.each(["cadastro", "login"] as const)("bloqueia o %s depois do limite, só para aquele IP", async (rota) => {
      const ip = novoIp();
      for (let i = 0; i < LIMITE_TENTATIVAS.limit; i++) await enviar(rota, {}, ip).expect(400);

      const res = await enviar(rota, {}, ip).expect(429);
      expect(res.body).toEqual({
        statusCode: 429,
        code: "TOO_MANY_REQUESTS",
        message: "Muitas tentativas. Aguarde alguns minutos e tente de novo.",
      });
      await enviar(rota, {}).expect(400);
    });
  });

  describe("rota privada", () => {
    it("sem token responde 401", async () => {
      await request(app.getHttpServer()).get("/autenticacao/usuario").expect(401, NAO_AUTENTICADO);
    });

    it("recusa token adulterado, expirado, de outro segredo ou sem assinatura", async () => {
      const { usuario, token } = await criarSessao(app);
      const jwt = jwtDaAplicacao(app);
      const base64 = (valor: object) => Buffer.from(JSON.stringify(valor)).toString("base64url");
      const invalidos = [
        "lixo",
        `${token.slice(0, -3)}abc`,
        await jwt.signAsync({ sub: usuario.id }, { expiresIn: -1 }),
        await new JwtService({ secret: "outro-segredo-com-mais-de-32-caracteres" }).signAsync({ sub: usuario.id }),
        `${base64({ alg: "none", typ: "JWT" })}.${base64({ sub: usuario.id })}.`,
        await jwt.signAsync({ sub: "nao-e-um-id" }),
      ];

      for (const invalido of invalidos) await buscarUsuario(invalido).expect(401, NAO_AUTENTICADO);
      await buscarUsuario(token).expect(200);
    });

    it("recusa token de conta excluída ou inexistente", async () => {
      const { token } = await criarSessao(app, { deletadoEm: new Date() });
      const inexistente = await jwtDaAplicacao(app).signAsync({ sub: randomUUID() });

      await buscarUsuario(token).expect(401, NAO_AUTENTICADO);
      await buscarUsuario(inexistente).expect(401, NAO_AUTENTICADO);
    });
  });
});
