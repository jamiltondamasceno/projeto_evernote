"use client";

import { catchError, type ErrorInfo } from "next/error";
import { useTransition } from "react";

import { ESTILO_BOTAO } from "@/components/estilo-botao";
import { cn } from "@/lib/utils";

import { AvisoPainel } from "./AvisoPainel";

/** Troca o conteúdo por um aviso quando ele não carrega, por exemplo com a api fora do ar. */
export const LimiteErro = catchError(function ErroAoCarregar({ titulo }: { titulo?: string }, { retry }: ErrorInfo) {
  return <ErroCarregamento titulo={titulo} tentarDeNovo={retry} />;
});

type ErroCarregamentoProps = { titulo?: string; tentarDeNovo: () => void };

export function ErroCarregamento({
  titulo = "Não foi possível carregar suas anotações",
  tentarDeNovo,
}: ErroCarregamentoProps) {
  const [isTentando, iniciar] = useTransition();
  return (
    <AvisoPainel
      isErro
      titulo={titulo}
      texto="Pode ser uma falha passageira. Tente de novo em instantes."
      acao={
        <button
          type="button"
          disabled={isTentando}
          onClick={() => iniciar(tentarDeNovo)}
          className={cn(ESTILO_BOTAO, "disabled:opacity-60")}
        >
          {isTentando ? "Tentando…" : "Tentar de novo"}
        </button>
      }
    />
  );
}
