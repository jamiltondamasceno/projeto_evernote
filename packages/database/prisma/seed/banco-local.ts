const HOSTS_LOCAIS = ["localhost", "127.0.0.1", "[::1]"];

/** Devolve a DATABASE_URL, ou lança erro se o seed não puder rodar neste ambiente. */
export function exigirBancoLocal(env: { NODE_ENV?: string; DATABASE_URL?: string }): string {
  if (env.NODE_ENV === "production") throw new Error("O seed não roda em produção");
  if (!env.DATABASE_URL) throw new Error("DATABASE_URL não definida");

  // As mensagens não mostram a URL: ela tem a senha do banco.
  if (!URL.canParse(env.DATABASE_URL)) throw new Error("DATABASE_URL inválida");
  const url = new URL(env.DATABASE_URL);
  // `?host=` vale mais que o endereço da URL para o driver do PostgreSQL.
  if (!HOSTS_LOCAIS.includes(url.hostname) || url.searchParams.has("host")) {
    throw new Error("O seed só roda em banco local");
  }
  return env.DATABASE_URL;
}
