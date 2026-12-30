"use client";

import { type FiltrosAnotacoes, type Situacao, TAMANHO_MAXIMO_BUSCA } from "@app/shared";
import { Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useEffectEvent, useId, useLayoutEffect, useRef } from "react";

import { enderecoAnotacoes, type FiltrosLidos, lerFiltrosDoEndereco, SEM_FILTROS } from "@/lib/anotacoes/filtros";
import { cn } from "@/lib/utils";

/** Pausa na digitação que dispara a busca. */
const ESPERA_BUSCA_MS = 300;

const OPCOES: { situacao: Situacao; rotulo: string }[] = [
  { situacao: "todas", rotulo: "Todas" },
  { situacao: "ativas", rotulo: "Ativas" },
  { situacao: "concluidas", rotulo: "Concluídas" },
];

/** Busca e filtro do painel. Precisa de um <Suspense> em volta, por ler o endereço. */
export function FiltrosPainel() {
  return <CamposFiltro {...lerFiltrosDoEndereco(useSearchParams())} />;
}

/**
 * Quem manda é o endereço; o campo só se antecipa a ele enquanto a pessoa digita. Antes de a
 * página terminar de carregar, o formulário e os links funcionam sem JavaScript.
 */
export function CamposFiltro({ filtros = SEM_FILTROS, erros = {} }: Partial<FiltrosLidos>) {
  const router = useRouter();
  const id = useId();
  const raiz = useRef<HTMLDivElement>(null);
  const campo = useRef<HTMLInputElement>(null);
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Com algo inválido, nenhum endereço montado aqui é igual ao atual.
  const endereco = erros.busca || erros.situacao ? undefined : enderecoAnotacoes(filtros);
  /** Para onde a tela está indo: pode estar à frente do endereço. */
  const destino = useRef({ filtros, endereco });
  /** Endereços pedidos aqui que ainda não chegaram. */
  const pedidos = useRef<string[]>([]);
  const isJaExibido = useRef(false);

  const cancelarEspera = () => {
    clearTimeout(espera.current);
    espera.current = undefined;
  };

  const navegar = (mudanca: Partial<FiltrosAnotacoes>, modo: "push" | "replace") => {
    cancelarEspera();
    const novos = { ...destino.current.filtros, ...mudanca };
    const novo = enderecoAnotacoes(novos);
    if (novo === destino.current.endereco) return;
    destino.current = { filtros: novos, endereco: novo };
    pedidos.current.push(novo);
    router[modo](novo, { scroll: false });
  };

  const buscaDigitada = () => campo.current?.value.trim() ?? "";
  // A digitação troca a entrada atual do histórico, em vez de criar uma por busca.
  const buscarAgora = () => navegar({ busca: buscaDigitada() }, "replace");
  const agendarBusca = () => {
    clearTimeout(espera.current);
    espera.current = setTimeout(buscarAgora, ESPERA_BUSCA_MS);
  };

  const acompanharEndereco = useEffectEvent(() => {
    const chegou = endereco === undefined ? -1 : pedidos.current.lastIndexOf(endereco);
    if (chegou >= 0) {
      // Foi pedido aqui: o que está no campo é igual ou mais novo.
      pedidos.current.splice(0, chegou + 1);
      return;
    }
    cancelarEspera();
    pedidos.current = [];
    destino.current = { filtros, endereco };
    if (isJaExibido.current && campo.current) campo.current.value = filtros.busca;
    // Na primeira vez, a pessoa pode ter digitado antes de a página terminar de carregar.
    else if (buscaDigitada() !== filtros.busca) agendarBusca();
    isJaExibido.current = true;
  });
  // Roda também quando a tela volta a ser exibida: ao sair dela, o Next só a oculta.
  useLayoutEffect(() => acompanharEndereco(), [endereco]);

  const esquecerPedidos = useEffectEvent(() => {
    cancelarEspera();
    pedidos.current = [];
  });
  // Um clique em outro lugar pode levar a outra tela, e a busca atrasada desfaria essa ida: ela
  // acontece antes do clique.
  const antesDoClique = useEffectEvent(({ target }: MouseEvent) => {
    const isAqui = target instanceof Node && raiz.current?.contains(target);
    if (espera.current !== undefined && !isAqui) buscarAgora();
  });
  useEffect(() => {
    const aoVoltarOuAvancar = () => esquecerPedidos();
    const aoClicar = (evento: MouseEvent) => antesDoClique(evento);
    window.addEventListener("popstate", aoVoltarOuAvancar);
    document.addEventListener("click", aoClicar, { capture: true });
    return () => {
      window.removeEventListener("popstate", aoVoltarOuAvancar);
      document.removeEventListener("click", aoClicar, { capture: true });
      esquecerPedidos();
    };
  }, []);

  return (
    <div ref={raiz} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <form
        action="/anotacoes"
        role="search"
        onSubmit={(evento) => {
          evento.preventDefault();
          buscarAgora();
        }}
        className="relative w-full sm:max-w-sm"
      >
        <label htmlFor={id} className="sr-only">
          Buscar nas anotações
        </label>
        <Search aria-hidden className="pointer-events-none absolute inset-y-0 left-3 my-auto size-5 text-foreground/60" />
        <input
          ref={campo}
          id={id}
          type="search"
          name="busca"
          defaultValue={filtros.busca}
          onChange={agendarBusca}
          maxLength={TAMANHO_MAXIMO_BUSCA}
          placeholder="Buscar nas anotações"
          autoComplete="off"
          enterKeyHint="search"
          className="peer w-full rounded-md border border-foreground/50 bg-background py-2.5 pr-12 pl-10 text-base outline-offset-2 placeholder:text-foreground/60 focus-visible:outline-2 focus-visible:outline-foreground [&::-webkit-search-cancel-button]:hidden"
        />
        {/* O placeholder só aparece com o campo vazio, quando não há o que limpar. */}
        <button
          type="button"
          aria-label="Limpar busca"
          onClick={() => {
            if (!campo.current) return;
            campo.current.value = "";
            campo.current.focus();
            buscarAgora();
          }}
          className="absolute inset-y-1 right-1 rounded px-2.5 peer-placeholder-shown:hidden hover:bg-foreground/5 focus-visible:outline-2 focus-visible:outline-foreground"
        >
          <X aria-hidden className="size-5" />
        </button>
        {filtros.situacao !== SEM_FILTROS.situacao && <input type="hidden" name="situacao" value={filtros.situacao} />}
      </form>
      <nav
        aria-label="Filtrar por situação"
        className="flex rounded-md border border-foreground/50 p-0.5 text-sm font-semibold"
      >
        {OPCOES.map(({ situacao, rotulo }) => {
          const isAtual = !erros.situacao && situacao === filtros.situacao;
          return (
            <Link
              key={situacao}
              href={enderecoAnotacoes({ busca: filtros.busca, situacao })}
              scroll={false}
              aria-current={isAtual ? "true" : undefined}
              onNavigate={(evento) => {
                // Leva junto o que foi digitado e ainda não está no endereço.
                evento.preventDefault();
                navegar({ busca: buscaDigitada(), situacao }, "push");
              }}
              className={cn(
                "flex-1 rounded px-3 py-2 text-center outline-offset-2 focus-visible:outline-2 focus-visible:outline-foreground",
                isAtual ? "bg-foreground text-background" : "hover:bg-foreground/5",
              )}
            >
              {rotulo}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
