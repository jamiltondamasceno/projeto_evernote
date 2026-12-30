import "server-only";

import { z } from "zod";

// Variáveis de ambiente do servidor do Next. Nada aqui chega ao navegador.
const serverEnvSchema = z.object({
  API_URL: z.url(),
  // Quantos proxies confiáveis há na frente do Next (ver lib/api/client-ip.ts).
  TRUSTED_PROXY_HOPS: z.coerce.number().int().min(0).default(0),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cached: ServerEnv | undefined;

export function getServerEnv(): ServerEnv {
  if (!cached) {
    const result = serverEnvSchema.safeParse(process.env);
    if (!result.success) {
      const fields = result.error.issues.map((i) => i.path.join(".")).join(", ");
      throw new Error(`Variáveis de ambiente inválidas: ${fields}`);
    }
    cached = result.data;
  }
  return cached;
}
