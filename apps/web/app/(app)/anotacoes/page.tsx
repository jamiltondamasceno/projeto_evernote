import type { Metadata } from "next";
import { Suspense } from "react";

import { AnuncioResultado } from "@/components/anotacoes/AnuncioResultado";
import { AvisoPainel } from "@/components/anotacoes/AvisoPainel";
import { CarregandoAnotacoes } from "@/components/anotacoes/CarregandoAnotacoes";
import { CamposFiltro, FiltrosPainel } from "@/components/anotacoes/FiltrosPainel";
import { LimiteErro } from "@/components/anotacoes/LimiteErro";
import { ListaAnotacoes } from "@/components/anotacoes/ListaAnotacoes";
import { BotaoLink } from "@/components/inicial/BotaoLink";
import { AvisoResultado } from "@/components/painel/AvisoResultado";
import { MolduraPainel } from "@/components/painel/MolduraPainel";
import { buscarAnotacoes } from "@/lib/anotacoes/consultas";
import { type FiltrosLidos, lerFiltros } from "@/lib/anotacoes/filtros";
import { exigirUsuario } from "@/lib/auth/sessao";

export const metadata: Metadata = { title: "Anotações | Projeto Evernote" };

export default function AnotacoesPage({ searchParams }: PageProps<"/anotacoes">) {
  const lidos = searchParams.then(lerFiltros);
  return (
    <MolduraPainel>
      <div className="mx-auto w-full max-w-6xl">
        <AvisoResultado />
        <h1 className="text-3xl font-semibold tracking-tighter sm:text-4xl">Anotações</h1>
        <Suspense fallback={<CamposFiltro />}>
          <FiltrosPainel />
        </Suspense>
        <AnuncioResultado>
          <Suspense fallback={<CarregandoAnotacoes />}>
            <Resultado lidos={lidos} />
          </Suspense>
        </AnuncioResultado>
      </div>
    </MolduraPainel>
  );
}

async function Resultado({ lidos }: { lidos: Promise<FiltrosLidos> }) {
  const { filtros, erros } = await lidos;
  // A chave faz cada consulta mostrar o próprio carregamento e não herdar o erro da anterior.
  return (
    <LimiteErro key={JSON.stringify([filtros, erros])}>
      <Suspense fallback={<CarregandoAnotacoes />}>
        <PrimeiraPagina filtros={filtros} erros={erros} />
      </Suspense>
    </LimiteErro>
  );
}

async function PrimeiraPagina({ filtros, erros }: FiltrosLidos) {
  await exigirUsuario();
  const erro = erros.busca ?? erros.situacao;
  if (erro) {
    return (
      <AvisoPainel
        titulo={erros.busca ? "Busca inválida" : "Filtro inválido"}
        texto={erro}
        acao={<BotaoLink href="/anotacoes">Limpar filtros</BotaoLink>}
      />
    );
  }
  return <ListaAnotacoes primeiraPagina={await buscarAnotacoes({ ...filtros, pagina: 1 })} filtros={filtros} />;
}
