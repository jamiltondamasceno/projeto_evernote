import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { DetalheAnotacao } from "@/components/anotacoes/DetalheAnotacao";
import { LimiteErro } from "@/components/anotacoes/LimiteErro";
import { AvisoResultado } from "@/components/painel/AvisoResultado";
import { MolduraPainel } from "@/components/painel/MolduraPainel";
import { buscarAnotacao } from "@/lib/anotacoes/consultas";
import { exigirUsuario } from "@/lib/auth/sessao";

export const metadata: Metadata = { title: "Anotação | Projeto Evernote" };

export default function AnotacaoPage({ params }: PageProps<"/anotacoes/[id]">) {
  return (
    <MolduraPainel>
      <div className="mx-auto w-full max-w-3xl">
        <AvisoResultado />
        <Link
          href="/anotacoes"
          className="-ml-2 inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-sm font-semibold hover:bg-foreground/5 focus-visible:outline-2 focus-visible:outline-foreground"
        >
          <ArrowLeft aria-hidden className="size-4" />
          Voltar às anotações
        </Link>
        <LimiteErro titulo="Não foi possível carregar a anotação">
          <Suspense fallback={<p role="status" className="mt-6">Carregando…</p>}>
            <Detalhe params={params} />
          </Suspense>
        </LimiteErro>
      </div>
    </MolduraPainel>
  );
}

async function Detalhe({ params }: { params: Promise<{ id: string }> }) {
  await exigirUsuario();
  return <DetalheAnotacao anotacao={await buscarAnotacao((await params).id)} />;
}
