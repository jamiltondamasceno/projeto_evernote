import "server-only";

import { type UsuarioLogado, usuarioLogadoSchema, VALIDADE_TOKEN_SEGUNDOS } from "@app/shared";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { z } from "zod";

import { ApiRequestError, apiFetch, apiFetchFluxo, type ApiFetchOptions } from "@/lib/api/client";
import { clientIpFrom } from "@/lib/api/client-ip";
import { getServerEnv } from "@/lib/env";

export const COOKIE_SESSAO = "sessao";

/** Guarda o token no cookie. Só pode ser chamada em Server Action ou Route Handler. */
export async function iniciarSessao(token: string): Promise<void> {
  (await cookies()).set(COOKIE_SESSAO, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: VALIDADE_TOKEN_SEGUNDOS,
  });
}

/** Apaga o cookie. Só pode ser chamada em Server Action ou Route Handler. */
export async function encerrarSessao(): Promise<void> {
  (await cookies()).delete(COOKIE_SESSAO);
}

/** IP de quem fez o pedido, para o limite de requisições da api. */
export async function obterIpCliente(): Promise<string | undefined> {
  return clientIpFrom(await headers(), getServerEnv().TRUSTED_PROXY_HOPS);
}

type OpcoesComSessao = Omit<ApiFetchOptions, "token" | "clientIp">;

async function identificacao(): Promise<Pick<ApiFetchOptions, "token" | "clientIp">> {
  return { token: (await cookies()).get(COOKIE_SESSAO)?.value, clientIp: await obterIpCliente() };
}

/** apiFetch em nome da pessoa logada. Sem sessão, a api responde 401. */
export async function apiFetchComSessao<S extends z.ZodType>(
  path: string,
  schema: S,
  options: OpcoesComSessao = {},
): Promise<z.infer<S>> {
  return apiFetch(path, schema, { ...options, ...(await identificacao()) });
}

/** apiFetchFluxo em nome da pessoa logada. */
export async function apiFetchFluxoComSessao(path: string, options: OpcoesComSessao = {}): Promise<Response> {
  return apiFetchFluxo(path, { ...options, ...(await identificacao()) });
}

/**
 * Pessoa logada, ou null. Quem decide é a api, nunca a presença do cookie: assim um
 * token inválido ou expirado conta como "sem sessão" em todas as telas, e /entrar e
 * /anotacoes não ficam redirecionando uma para a outra.
 */
export const obterUsuario = cache(async (): Promise<UsuarioLogado | null> => {
  if (!(await cookies()).has(COOKIE_SESSAO)) return null;
  try {
    return await apiFetchComSessao("/autenticacao/usuario", usuarioLogadoSchema);
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 401) return null;
    throw error;
  }
});

/** Pessoa logada; sem sessão, leva a /entrar. Use em toda página da área logada. */
export async function exigirUsuario(): Promise<UsuarioLogado> {
  return (await obterUsuario()) ?? redirect("/entrar");
}
