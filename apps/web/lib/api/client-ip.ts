/**
 * IP do cliente para repassar à api (usado no limite de requisições).
 * O começo do X-Forwarded-For é escrito por quem faz o pedido e não é confiável;
 * só o que os SEUS proxies acrescentaram ao final vale. `trustedHops` é quantos
 * proxies confiáveis ficam na frente do Next (0 = nenhum).
 */
export function clientIpFrom(headers: Headers, trustedHops: number): string | undefined {
  if (trustedHops < 1) return undefined;
  const parts = (headers.get("x-forwarded-for") ?? "").split(",").map((p) => p.trim()).filter(Boolean);
  return parts[parts.length - trustedHops];
}
