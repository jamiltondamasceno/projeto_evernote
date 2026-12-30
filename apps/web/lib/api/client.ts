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
  /** Vai como JSON, exceto FormData, enviado como multipart. */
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

type OpcoesChamada = Omit<ApiFetchOptions, "timeoutMs" | "signal"> & { signal: AbortSignal };

async function chamarApi(path: string, { body, headers, token, clientIp, ...init }: OpcoesChamada): Promise<Response> {
  const requestHeaders = new Headers(headers);
  requestHeaders.set("accept", "application/json");
  if (token) requestHeaders.set("authorization", `Bearer ${token}`);
  if (clientIp) requestHeaders.set("x-forwarded-for", clientIp);
  // No FormData, é o fetch que define o content-type, com o separador das partes.
  const isJson = body !== undefined && !(body instanceof FormData);
  if (isJson) requestHeaders.set("content-type", "application/json");

  const response = await fetch(resolveApiUrl(path), {
    ...init,
    headers: requestHeaders,
    body: isJson ? JSON.stringify(body) : (body as FormData | undefined),
  });
  if (response.ok) return response;

  const parsed = apiErrorSchema.safeParse(await response.json().catch(() => undefined));
  throw new ApiRequestError(
    parsed.success
      ? parsed.data
      : { statusCode: response.status, code: CommonErrorCode.INTERNAL_ERROR, message: "Erro inesperado" },
  );
}

// Único arquivo do web que chama a api (BFF). apiFetch valida a resposta com o schema de
// @app/shared antes de devolver. Rota privada: use apiFetchComSessao (lib/auth/sessao.ts).
export async function apiFetch<S extends z.ZodType>(
  path: string,
  schema: S,
  { timeoutMs = DEFAULT_TIMEOUT_MS, signal, ...options }: ApiFetchOptions = {},
): Promise<z.infer<S>> {
  const timeout = AbortSignal.timeout(timeoutMs);
  const response = await chamarApi(path, {
    ...options,
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
  const data: unknown = response.status === 204 ? undefined : await response.json().catch(() => undefined);
  return schema.parse(data);
}

/**
 * Resposta que não é JSON, para repassar em fluxo. O prazo vale até a api começar a responder:
 * depois disso, a velocidade é a da conexão de quem baixa. `signal` cancela a qualquer momento.
 */
export async function apiFetchFluxo(
  path: string,
  { timeoutMs = DEFAULT_TIMEOUT_MS, signal, ...options }: ApiFetchOptions = {},
): Promise<Response> {
  const prazo = new AbortController();
  const relogio = setTimeout(() => prazo.abort(new DOMException("Tempo esgotado", "TimeoutError")), timeoutMs);
  try {
    return await chamarApi(path, {
      ...options,
      signal: signal ? AbortSignal.any([signal, prazo.signal]) : prazo.signal,
    });
  } finally {
    clearTimeout(relogio);
  }
}
