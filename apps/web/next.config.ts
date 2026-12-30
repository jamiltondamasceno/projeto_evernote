import path from "node:path";

import type { NextConfig } from "next";

import { securityHeaders } from "./lib/security-headers";

const nextConfig: NextConfig = {
  // Cache Components: dados por usuário são sempre dinâmicos (dentro de
  // <Suspense>). Nunca use "use cache" em função que lê sessão ou dado do usuário.
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  // A imagem Docker liga BUILD_STANDALONE=1: gera um servidor mínimo em .next/standalone.
  // O pnpm usa links entre pacotes; o Next precisa saber onde fica a raiz do monorepo.
  ...(process.env.BUILD_STANDALONE
    ? { output: "standalone" as const, outputFileTracingRoot: path.join(import.meta.dirname, "../..") }
    : {}),
  experimental: {
    // Imagem de 5 MB mais cerca de 100 KB para os textos e o formato multipart.
    serverActions: { bodySizeLimit: "5.1mb" },
  },
  // O otimizador guarda o resultado em um cache comum a todos: só imagens públicas passam por ele.
  images: { localPatterns: [{ pathname: "/images/**", search: "" }] },
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders(process.env.NODE_ENV === "development") }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
