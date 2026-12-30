import { rm } from "node:fs/promises";

/** Apaga a pasta temporária de imagens criada em playwright.config.ts. */
export default async function apagarImagens(): Promise<void> {
  const pasta = process.env.PASTA_IMAGENS_E2E;
  if (pasta) await rm(pasta, { recursive: true, force: true });
}
