"use client";

import { type AnotacaoResumida, ANOTACOES_POR_PAGINA, type ListaAnotacoes as Lista, PAGINA_MAXIMA } from "@app/shared";
import { unstable_rethrow } from "next/navigation";
import { startTransition, useRef, useState, useTransition } from "react";

import { ESTILO_BOTAO } from "@/components/estilo-botao";
import { BotaoLink } from "@/components/inicial/BotaoLink";
import { type Aviso, AvisoFlutuante } from "@/components/painel/AvisoFlutuante";
import { carregarMaisAnotacoes, definirConclusao } from "@/lib/anotacoes/acoes";
import { avisoDaConclusao } from "@/lib/anotacoes/aviso-conclusao";
import { ERRO_AO_CONCLUIR } from "@/lib/anotacoes/estado-formulario";
import { cn } from "@/lib/utils";

import { AvisoPainel } from "./AvisoPainel";
import { CartaoAnotacao } from "./CartaoAnotacao";
import { ESTILO_GRADE } from "./estilo-grade";

type EstadoLista = Lista & {
  /** Primeira página que veio do servidor e deu origem a este estado. */
  primeiraPagina: Lista;
  paginasCarregadas: number;
  /** Primeira anotação do último "Carregar mais": recebe o foco. */
  idPrimeiraNova?: string;
  temErro: boolean;
};

const estadoInicial = (primeiraPagina: Lista): EstadoLista => ({
  ...primeiraPagina,
  primeiraPagina,
  paginasCarregadas: 1,
  temErro: false,
});

const semRepetidas = (anotacoes: AnotacaoResumida[]) => [...new Map(anotacoes.map((a) => [a.id, a])).values()];

const focar = (elemento: HTMLElement | null) => elemento?.focus({ preventScroll: true });

export function ListaAnotacoes({ primeiraPagina, busca }: { primeiraPagina: Lista; busca: string }) {
  const [estado, setEstado] = useState(() => estadoInicial(primeiraPagina));
  const [isCarregando, iniciar] = useTransition();
  const [aviso, setAviso] = useState<Aviso>();
  /** Anotações com a conclusão sendo salva: ignoram novos cliques até a resposta. */
  const salvando = useRef(new Set<string>());

  // O servidor mandou uma lista mais nova (outra busca, volta ao painel): recomeça por ela.
  if (estado.primeiraPagina !== primeiraPagina) setEstado(estadoInicial(primeiraPagina));

  const { anotacoes, total, paginasCarregadas, idPrimeiraNova, temErro } = estado;
  const temMais = paginasCarregadas * ANOTACOES_POR_PAGINA < total && paginasCarregadas < PAGINA_MAXIMA;

  const carregarMais = () => {
    if (isCarregando) return;
    iniciar(async () => {
      const pagina = paginasCarregadas + 1;
      const mais = await carregarMaisAnotacoes({ busca, pagina }, total).catch((error: unknown) => {
        unstable_rethrow(error); // sessão encerrada: o Next leva a /entrar
        return null;
      });
      setEstado((atual) => {
        // A lista recomeçou enquanto a página vinha: o resultado não serve mais.
        if (atual.primeiraPagina !== primeiraPagina) return atual;
        if (!mais) return { ...atual, temErro: true };
        const novas = semRepetidas(mais.isListaInteira ? mais.anotacoes : [...atual.anotacoes, ...mais.anotacoes]);
        return {
          primeiraPagina,
          anotacoes: novas,
          total: mais.total,
          paginasCarregadas: pagina,
          idPrimeiraNova: novas[atual.anotacoes.length]?.id,
          temErro: false,
        };
      });
    });
  };

  // Muda só o card, sem reler a lista: as páginas já carregadas e a rolagem ficam como estão.
  const concluir = (id: string, concluida: boolean) => {
    if (salvando.current.has(id)) return;
    salvando.current.add(id);
    const marcar = (valor: boolean) =>
      setEstado((atual) => ({
        ...atual,
        anotacoes: atual.anotacoes.map((anotacao) =>
          anotacao.id === id ? { ...anotacao, concluida: valor } : anotacao,
        ),
      }));
    setAviso(undefined);
    marcar(concluida);
    startTransition(async () => {
      const { erro } = await definirConclusao(id, concluida)
        .catch((error: unknown) => {
          unstable_rethrow(error); // sessão encerrada: o Next leva a /entrar
          return { erro: ERRO_AO_CONCLUIR };
        })
        .finally(() => salvando.current.delete(id));
      // Marca de novo também no sucesso: a lista pode ter sido relida antes de a mudança ser salva.
      marcar(erro ? !concluida : concluida);
      setAviso(avisoDaConclusao(concluida, erro));
    });
  };

  return (
    <>
      <p role="status" className="mt-6 text-sm text-foreground/75">
        {total === 1 ? "1 anotação" : `${total} anotações`}
      </p>
      {anotacoes.length === 0 && (busca ? <BuscaSemResultado busca={busca} /> : <NenhumaAnotacao />)}
      {anotacoes.length > 0 && (
        <ul className={ESTILO_GRADE}>
          {anotacoes.map((anotacao) => (
            <li
              key={anotacao.id}
              tabIndex={-1}
              ref={anotacao.id === idPrimeiraNova ? focar : undefined}
              className="min-w-0 rounded-xl outline-offset-2 focus-visible:outline-2 focus-visible:outline-foreground"
            >
              <CartaoAnotacao anotacao={anotacao} aoConcluir={(concluida) => concluir(anotacao.id, concluida)} />
            </li>
          ))}
        </ul>
      )}
      {temMais && (
        <div className="mt-8 flex flex-col items-center gap-3 text-center">
          {temErro && <p role="alert">Não foi possível carregar mais anotações. Tente de novo.</p>}
          {/* aria-disabled mantém o foco no botão durante o carregamento. */}
          <button
            type="button"
            aria-disabled={isCarregando}
            onClick={carregarMais}
            className={cn(ESTILO_BOTAO, "aria-disabled:opacity-60")}
          >
            {isCarregando ? "Carregando…" : "Carregar mais"}
          </button>
        </div>
      )}
      <AvisoFlutuante aviso={aviso} aoFechar={setAviso} />
    </>
  );
}

function NenhumaAnotacao() {
  return (
    <AvisoPainel
      titulo="Crie sua primeira anotação"
      texto="Suas ideias, listas e lembretes aparecem aqui."
      acao={<BotaoLink href="/anotacoes/nova">Nova anotação</BotaoLink>}
    />
  );
}

function BuscaSemResultado({ busca }: { busca: string }) {
  return (
    <AvisoPainel
      titulo="Nenhuma anotação encontrada"
      texto={`Nenhum título contém “${busca}”.`}
      acao={<BotaoLink href="/anotacoes">Limpar busca</BotaoLink>}
    />
  );
}
