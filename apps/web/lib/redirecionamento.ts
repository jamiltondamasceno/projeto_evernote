import { unstable_rethrow } from "next/navigation";

/**
 * Diz se a ação foi interrompida por um redirect do servidor, como a ida a /entrar quando a
 * sessão termina. Quem troca de tela é o próprio Next: fora de uma transição, basta não tratar
 * como falha.
 */
export function isRedirecionamento(error: unknown): boolean {
  try {
    unstable_rethrow(error);
    return false;
  } catch {
    return true;
  }
}
