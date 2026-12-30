"use client";

import {
  type AnotacaoResumida,
  ANOTACOES_POR_PAGINA,
  type FiltrosAnotacoes,
  type ListaAnotacoes as Lista,
  PAGINA_MAXIMA,
  type Situacao,
} from "@app/shared";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import { ESTILO_BOTAO } from "@/components/estilo-botao";
import { BotaoLink } from "@/components/inicial/BotaoLink";
import { type Aviso, AvisoFlutuante } from "@/components/painel/AvisoFlutuante";
import { carregarMaisAnotacoes, definirConclusao } from "@/lib/anotacoes/acoes";
import { avisoDaConclusao } from "@/lib/anotacoes/aviso-conclusao";
import { isListaDesatualizada, registrarConclusao } from "@/lib/anotacoes/conclusoes";
import { ERRO_AO_CONCLUIR } from "@/lib/anotacoes/estado-formulario";
import { isRedirecionamento } from "@/lib/redirecionamento";
import { cn } from "@/lib/utils";

import { useAnuncio } from "./AnuncioResultado";
import { AvisoPainel } from "./AvisoPainel";
import { CartaoAnotacao } from "./CartaoAnotacao";
import { ESTILO_GRADE } from "./estilo-grade";

type EstadoLista = Lista & {
  /** Primeira página que veio do servidor e deu origem a este estado. */
  primeiraPagina: Lista;
  /** Quem recebe o foco depois da última mudança: uma anotação ou, sem nenhuma, o total. */
  foco?: { alvo: string; focar: (elemento: HTMLElement | null) => void };
  temErro: boolean;
};

const estadoInicial = (primeiraPagina: Lista): EstadoLista => ({
  ...primeiraPagina,
  primeiraPagina,
  temErro: false,
});

function semRepetidas(anotacoes: AnotacaoResumida[]) {
  const ids = new Set<string>();
  return anotacoes.filter(({ id }) => !ids.has(id) && ids.add(id));
}

const TOTAL = "total";

/** Uma vez só: ao voltar para a tela, o React chama os refs de novo, e o foco não deve pular. */
function focarEm(alvo = TOTAL): EstadoLista["foco"] {
  let isFeito = false;
  const focar = (elemento: HTMLElement | null) => {
    if (!elemento || isFeito) return;
    isFeito = true;
    // Nunca tira o foco de quem já foi digitar uma busca.
    if (!document.activeElement?.closest("[role=search]")) elemento.focus({ preventScroll: true });
  };
  return { alvo, focar };
}

const temFoco = (id: string) => document.activeElement?.closest("li")?.dataset.anotacao === id;

type ListaAnotacoesProps = { primeiraPagina: Lista; filtros: FiltrosAnotacoes };

export function ListaAnotacoes({ primeiraPagina, filtros }: ListaAnotacoesProps) {
  const router = useRouter();
  const [estado, setEstado] = useState(() => estadoInicial(primeiraPagina));
  const [isCarregando, setIsCarregando] = useState(false);
  const [aviso, setAviso] = useState<Aviso>();
  /** Anotações com a conclusão sendo salva: ignoram novos cliques até a resposta. */
  const salvando = useRef(new Set<string>());
  /** Anotações que saíram da lista por não combinarem mais com o filtro, em ordem. */
  const saidas = useRef<string[]>([]);
  const isExibida = useRef(false);
  const ultimaConferida = useRef<Lista>(undefined);

  // O servidor mandou uma lista mais nova (volta ao painel): recomeça por ela.
  if (estado.primeiraPagina !== primeiraPagina) setEstado(estadoInicial(primeiraPagina));

  const { anotacoes, total, foco, temErro } = estado;
  const paginas = Math.ceil(anotacoes.length / ANOTACOES_POR_PAGINA);
  const temMais = anotacoes.length < total && paginas < PAGINA_MAXIMA;
  const refDoFoco = (alvo: string) => (foco?.alvo === alvo ? foco.focar : undefined);

  // Sem useTransition: enquanto uma transição assíncrona não termina, o React segura as outras,
  // e a busca ou o filtro escolhido nesse meio-tempo só apareceria depois desta resposta.
  const carregarMais = async () => {
    if (isCarregando) return;
    setIsCarregando(true);
    const saidasAntes = saidas.current.length;
    const mais = await carregarMaisAnotacoes(filtros, { quantidade: anotacoes.length, total }).catch(
      (error: unknown) => (isRedirecionamento(error) ? undefined : null),
    );
    if (mais === undefined) return;
    setIsCarregando(false);
    // Saíram enquanto a resposta vinha: ela pode ter sido lida antes e trazê-las de volta.
    const sairam = new Set(saidas.current.slice(saidasAntes));
    setEstado((atual) => {
      // A lista recomeçou enquanto a página vinha: o resultado não serve mais.
      if (atual.primeiraPagina !== primeiraPagina) return atual;
      if (!mais) return { ...atual, temErro: true };
      const trazidas = mais.anotacoes.filter(({ id }) => !sairam.has(id));
      const novas = semRepetidas(mais.isListaInteira ? trazidas : [...atual.anotacoes, ...trazidas]);
      return {
        primeiraPagina,
        anotacoes: novas,
        total: mais.isListaInteira ? mais.total - (mais.anotacoes.length - trazidas.length) : atual.total,
        foco: focarEm((novas[atual.anotacoes.length] ?? novas.at(-1))?.id),
        temErro: false,
      };
    });
  };

  // Todas as anotações da tela saíram, mas ainda há outras: traz as próximas.
  const isSemVisiveis = anotacoes.length === 0 && total > 0;
  const completarLista = useEffectEvent(carregarMais);
  useEffect(() => {
    if (!isSemVisiveis) return;
    // Fora do efeito síncrono: no modo estrito o React o executa duas vezes.
    const espera = setTimeout(() => void completarLista());
    return () => clearTimeout(espera);
  }, [isSemVisiveis]);

  useEffect(() => {
    isExibida.current = true;
    return () => {
      isExibida.current = false;
    };
  }, []);

  useEffect(() => {
    // Uma vez por lista: ao voltar da tela de uma anotação, as páginas carregadas continuam aqui.
    if (ultimaConferida.current === primeiraPagina) return;
    ultimaConferida.current = primeiraPagina;
    if (isListaDesatualizada(primeiraPagina)) router.refresh();
  }, [primeiraPagina, router]);

  // Muda só o card, sem reler a lista: as páginas já carregadas e a rolagem ficam como estão.
  const concluir = async (id: string, concluida: boolean) => {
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
    const resultado = await definirConclusao(id, concluida).catch((error: unknown) =>
      isRedirecionamento(error) ? undefined : { erro: ERRO_AO_CONCLUIR },
    );
    salvando.current.delete(id);
    if (!resultado) return;
    setAviso(avisoDaConclusao(concluida, resultado.erro));
    if (resultado.erro) return marcar(!concluida);

    registrarConclusao();
    // A pessoa já foi para outro filtro ou tela, que pode ter sido lida antes de a mudança ser salva.
    if (!isExibida.current) router.refresh();
    const continuaNaLista = filtros.situacao === "todas" || concluida === (filtros.situacao === "concluidas");
    // Marca de novo também no sucesso: a lista pode ter sido relida antes de a mudança ser salva.
    if (continuaNaLista) marcar(concluida);
    else retirar(id);
  };

  const retirar = (id: string) => {
    saidas.current.push(id);
    const isComFoco = temFoco(id);
    setEstado((atual) => {
      const posicao = atual.anotacoes.findIndex((anotacao) => anotacao.id === id);
      // Uma releitura da lista já veio sem ela, e com o total certo.
      if (posicao < 0) return atual;
      const restantes = atual.anotacoes.toSpliced(posicao, 1);
      return {
        ...atual,
        anotacoes: restantes,
        total: atual.total - 1,
        foco: isComFoco ? focarEm((restantes[posicao] ?? restantes.at(-1))?.id) : atual.foco,
      };
    });
  };

  const textoTotal = total === 1 ? "1 anotação" : `${total} anotações`;
  const temFiltro = filtros.busca !== "" || filtros.situacao !== "todas";
  useAnuncio(total === 0 && temFiltro ? "Nenhuma anotação encontrada" : `Resultado: ${textoTotal}`);

  return (
    <>
      <p
        ref={refDoFoco(TOTAL)}
        tabIndex={-1}
        className="mt-6 text-sm text-foreground/75 outline-offset-2 focus-visible:outline-2 focus-visible:outline-foreground"
      >
        {textoTotal}
      </p>
      {total === 0 && (temFiltro ? <NenhumaEncontrada {...filtros} /> : <NenhumaAnotacao />)}
      {anotacoes.length > 0 && (
        <ul className={ESTILO_GRADE}>
          {anotacoes.map((anotacao) => (
            <li
              key={anotacao.id}
              tabIndex={-1}
              ref={refDoFoco(anotacao.id)}
              data-anotacao={anotacao.id}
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

const EXPLICACOES: Record<Situacao, { comBusca: string; semBusca: string }> = {
  todas: { comBusca: "Nenhuma anotação contém", semBusca: "Você ainda não tem anotações." },
  ativas: { comBusca: "Nenhuma anotação ativa contém", semBusca: "Você não tem anotações ativas." },
  concluidas: { comBusca: "Nenhuma anotação concluída contém", semBusca: "Você não tem anotações concluídas." },
};

function NenhumaEncontrada({ busca, situacao }: FiltrosAnotacoes) {
  const { comBusca, semBusca } = EXPLICACOES[situacao];
  return (
    <AvisoPainel
      titulo="Nenhuma anotação encontrada"
      texto={busca ? `${comBusca} “${busca}” no título ou na descrição.` : semBusca}
      acao={<BotaoLink href="/anotacoes">Limpar filtros</BotaoLink>}
    />
  );
}
