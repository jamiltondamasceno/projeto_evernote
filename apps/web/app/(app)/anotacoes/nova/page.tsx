import type { Metadata } from "next";
import { Suspense } from "react";

import { AnotacaoForm } from "@/components/anotacoes/AnotacaoForm";
import { MolduraPainel } from "@/components/painel/MolduraPainel";
import { criarAnotacao } from "@/lib/anotacoes/acoes";
import { exigirUsuario } from "@/lib/auth/sessao";

export const metadata: Metadata = { title: "Nova anotação | Projeto Evernote" };

export default function NovaAnotacaoPage() {
  return (
    <MolduraPainel>
      <div className="mx-auto w-full max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tighter sm:text-4xl">Nova anotação</h1>
        <Suspense fallback={<p role="status" className="mt-6">Carregando…</p>}>
          <Formulario />
        </Suspense>
      </div>
    </MolduraPainel>
  );
}

async function Formulario() {
  await exigirUsuario();
  return <AnotacaoForm acao={criarAnotacao} />;
}
