import { z } from "zod";

// Toda variável de ambiente lida pela api passa por aqui. Variável nova:
// acrescente ao schema, ao env.example.
export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.url(),
  WEB_ORIGIN: z.url(),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): Env {
  const result = envSchema.safeParse(config);
  if (!result.success) {
    const fields = result.error.issues.map((i) => i.path.join(".")).join(", ");
    // Só os nomes das variáveis: nunca os valores.
    throw new Error(`Variáveis de ambiente inválidas: ${fields}`);
  }
  return result.data;
}
