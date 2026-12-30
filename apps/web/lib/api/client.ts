import "server-only";

import { type ApiError, apiErrorSchema, CommonErrorCode } from "@app/shared";
import type { z } from "zod";

import { getServerEnv } from "@/lib/env";

/** Erro da api já no envelope padrão. */
export class ApiRequestError extends Error {
  constructor(readonly body: ApiError) {
    super(body.message);
    this.name = "ApiRequestError";
  }

  get status(): number {
    return this.body.statusCode;
  }
}

export interface ApiFetchOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  /** Token de sessão da pessoa logada; use apiFetchComSessao em vez de passá-lo à mão. */
  token?: string;
  /** IP do cliente, obtido com clientIpFrom; repassado para os limites da api. */
  clientIp?: string;
  /** Prazo da chamada em ms (padrão: 10 s). Estoura com TimeoutError. */
  timeoutMs?: number;
}

const DEFAULT_TIMEOUT_MS = 10_000;

// Só caminho relativo ao host da api: um valor como "https://outro.com" ou
// "//outro.com" trocaria o destino (SSRF) porque `new URL(path, base)` o aceita.
function resolveApiUrl(path: string): URL {
  const invalid = new Error("apiFetch aceita apenas caminhos da própria api (ex.: /health).");
  if (!path.startsWith("/") || path.startsWith("//")) throw invalid;
  const base = new URL(getServerEnv().API_URL);
  const url = new URL(path, base);
  if (url.origin !== base.origin) throw invalid;
  return url;
}

// Único ponto do web que chama a api (BFF). Valida a resposta com o schema de
// @app/shared antes de devolver. Rota privada: use apiFetchComSessao (lib/auth/sessao.ts).
export async function apiFetch<S extends z.ZodType>(
  path: string,
  schema: S,
  { body, headers, token, clientIp, timeoutMs = DEFAULT_TIMEOUT_MS, signal, ...init }: ApiFetchOptions = {},
): Promise<z.infer<S>> {
  const requestHeaders = new Headers(headers);
  requestHeaders.set("accept", "application/json");
  if (token) requestHeaders.set("authorization", `Bearer ${token}`);
  if (clientIp) requestHeaders.set("x-forwarded-for", clientIp);
  if (body !== undefined) requestHeaders.set("content-type", "application/json");

  const timeout = AbortSignal.timeout(timeoutMs);
  const response = await fetch(resolveApiUrl(path), {
    ...init,
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    headers: requestHeaders,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const data: unknown = response.status === 204 ? undefined : await response.json().catch(() => undefined);

  if (!response.ok) {
    const parsed = apiErrorSchema.safeParse(data);
    throw new ApiRequestError(
      parsed.success
        ? parsed.data
        : { statusCode: response.status, code: CommonErrorCode.INTERNAL_ERROR, message: "Erro inesperado" },
    );
  }

  return schema.parse(data);
}
