import type { Metadata } from "next";
import { Suspense } from "react";

import { AnotacaoForm } from "@/components/anotacoes/AnotacaoForm";
import { LimiteErro } from "@/components/anotacoes/LimiteErro";
import { MolduraPainel } from "@/components/painel/MolduraPainel";
import { salvarAnotacao } from "@/lib/anotacoes/acoes";
import { buscarAnotacao } from "@/lib/anotacoes/consultas";
import { exigirUsuario } from "@/lib/auth/sessao";

export const metadata: Metadata = { title: "Editar anotação | Projeto Evernote" };

export default function EditarAnotacaoPage({ params }: PageProps<"/anotacoes/[id]/editar">) {
  return (
    <MolduraPainel>
      <div className="mx-auto w-full max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tighter sm:text-4xl">Editar anotação</h1>
        <LimiteErro titulo="Não foi possível carregar a anotação">
          <Suspense fallback={<p role="status" className="mt-6">Carregando…</p>}>
            <Formulario params={params} />
          </Suspense>
        </LimiteErro>
      </div>
    </MolduraPainel>
  );
}

async function Formulario({ params }: { params: Promise<{ id: string }> }) {
  await exigirUsuario();
  const anotacao = await buscarAnotacao((await params).id);
  return <AnotacaoForm acao={salvarAnotacao.bind(null, anotacao.id)} anotacao={anotacao} />;
}
