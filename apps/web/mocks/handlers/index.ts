import type { RequestHandler } from "msw";

// Handlers padrão (caminho feliz) da api, um arquivo por recurso quando crescer.
// Cada teste sobrescreve com server.use(...) para cenários de erro.
export const handlers: RequestHandler[] = [];
