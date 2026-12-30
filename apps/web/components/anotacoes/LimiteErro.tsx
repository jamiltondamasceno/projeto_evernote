"use client";

import { catchError, type ErrorInfo } from "next/error";
import { useTransition } from "react";

import { ESTILO_BOTAO } from "@/components/estilo-botao";
import { cn } from "@/lib/utils";

import { AvisoPainel } from "./AvisoPainel";

/** Troca a lista por um aviso quando ela não carrega, por exemplo com a api fora do ar. */
export const LimiteErro = catchError(function ErroAoCarregar(_props: object, { retry }: ErrorInfo) {
  return <ErroCarregamento tentarDeNovo={retry} />;
});

export function ErroCarregamento({ tentarDeNovo }: { tentarDeNovo: () => void }) {
  const [isTentando, iniciar] = useTransition();
  return (
    <AvisoPainel
      isErro
      titulo="Não foi possível carregar suas anotações"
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
