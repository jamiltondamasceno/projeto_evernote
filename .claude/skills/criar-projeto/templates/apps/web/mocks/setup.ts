import "@testing-library/jest-dom/vitest";

import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll } from "vitest";

import { API_URL } from "@/mocks/api-url";
import { server } from "@/mocks/server";

// Atribuição FIXA (nunca `??=`): o teste não pode depender do ambiente. Se o shell ou
// um pipeline definir API_URL (ex.: http://localhost:4000), com `??=` esse valor venceria
// e os handlers divergiriam das URLs dos testes.
process.env.API_URL = API_URL;

// Requisição sem handler falha o teste: nada de chamada real à api.
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  server.resetHandlers();
  cleanup();
});
afterAll(() => server.close());
