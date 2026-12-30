import { minutes } from "@nestjs/throttler";

/**
 * Pedidos por IP nas rotas que o painel chama a cada busca. Quem digita devagar gera até uma
 * busca a cada 300 ms (200 por minuto): o limite geral, de 100, acabaria no meio da digitação.
 */
export const LIMITE_PAINEL = { limit: 300, ttl: minutes(1) };
