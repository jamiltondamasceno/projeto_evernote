import type { Metadata } from "next";
import { Suspense } from "react";

import { ESTILO_BOTAO } from "@/components/estilo-botao";
import { sair } from "@/lib/auth/acoes";
import { exigirUsuario } from "@/lib/auth/sessao";

export const metadata: Metadata = { title: "Anotações | Projeto Evernote" };

export default function AnotacoesPage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 bg-cream px-4 py-10 text-center">
      <Suspense fallback={<p>Carregando…</p>}>
        <Saudacao />
      </Suspense>
    </main>
  );
}

async function Saudacao() {
  const { nome } = await exigirUsuario();
  return (
    <>
      <h1 className="max-w-full text-4xl font-semibold tracking-tighter wrap-break-word">Olá, {nome}</h1>
      <form action={sair}>
        <button type="submit" className={ESTILO_BOTAO}>
          Sair
        </button>
      </form>
    </>
  );
}
