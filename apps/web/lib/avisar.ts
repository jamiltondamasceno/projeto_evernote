import "server-only";

import { cookies } from "next/headers";

import { type CodigoAviso, COOKIE_AVISO } from "./avisos";

/**
 * Deixa um aviso para a próxima tela mostrar uma vez, com <AvisoResultado>. Só pode ser
 * chamada em Server Action ou Route Handler.
 */
export async function avisar(codigo: CodigoAviso): Promise<void> {
  (await cookies()).set(COOKIE_AVISO, codigo, {
    // A tela lê e apaga o cookie no navegador; ele não guarda nada sensível.
    httpOnly: false,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60,
  });
}
