import { consultaAnotacoesSchema } from "@app/shared";
import type { Metadata } from "next";
import { Suspense } from "react";

import { AvisoPainel } from "@/components/anotacoes/AvisoPainel";
import { BuscaForm } from "@/components/anotacoes/BuscaForm";
import { CarregandoAnotacoes } from "@/components/anotacoes/CarregandoAnotacoes";
import { LimiteErro } from "@/components/anotacoes/LimiteErro";
import { ListaAnotacoes } from "@/components/anotacoes/ListaAnotacoes";
import { BotaoLink } from "@/components/inicial/BotaoLink";
import { AvisoResultado } from "@/components/painel/AvisoResultado";
import { MolduraPainel } from "@/components/painel/MolduraPainel";
import { buscarAnotacoes } from "@/lib/anotacoes/consultas";
import { exigirUsuario } from "@/lib/auth/sessao";

export const metadata: Metadata = { title: "Anotações | Projeto Evernote" };

type Busca = { valor: string; erro?: string };

export default function AnotacoesPage({ searchParams }: PageProps<"/anotacoes">) {
  const busca = searchParams.then(({ busca: valor }) => lerBusca(valor));
  return (
    <MolduraPainel>
      <div className="mx-auto w-full max-w-6xl">
        <AvisoResultado />
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-3xl font-semibold tracking-tighter sm:text-4xl">Anotações</h1>
          <Suspense fallback={<BuscaForm />}>
            <BuscaAtual busca={busca} />
          </Suspense>
        </div>
        <Suspense fallback={<CarregandoAnotacoes />}>
          <Resultado busca={busca} />
        </Suspense>
      </div>
    </MolduraPainel>
  );
}

async function BuscaAtual({ busca }: { busca: Promise<Busca> }) {
  return <BuscaForm busca={(await busca).valor} />;
}

async function Resultado({ busca }: { busca: Promise<Busca> }) {
  const { valor, erro } = await busca;
  // A chave faz cada busca mostrar o próprio carregamento e não herdar o erro da anterior.
  return (
    <LimiteErro key={erro ?? valor}>
      <Suspense fallback={<CarregandoAnotacoes />}>
        <PrimeiraPagina valor={valor} erro={erro} />
      </Suspense>
    </LimiteErro>
  );
}

async function PrimeiraPagina({ valor, erro }: Busca) {
  await exigirUsuario();
  if (erro) {
    return (
      <AvisoPainel titulo="Busca inválida" texto={erro} acao={<BotaoLink href="/anotacoes">Limpar busca</BotaoLink>} />
    );
  }
  return <ListaAnotacoes primeiraPagina={await buscarAnotacoes({ busca: valor, pagina: 1 })} busca={valor} />;
}

function lerBusca(valor: string | string[] | undefined): Busca {
  const { data, error } = consultaAnotacoesSchema.shape.busca.safeParse(valor);
  return data === undefined ? { valor: "", erro: error?.issues[0]?.message } : { valor: data };
}
