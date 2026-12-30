"use client";

import { CircleCheck, TriangleAlert, X } from "lucide-react";
import { useEffect, useLayoutEffect } from "react";

import { cn } from "@/lib/utils";

const DURACAO_MS = 6_000;

export type Aviso = { texto: string; isErro?: boolean };

type AvisoFlutuanteProps = {
  aviso: Aviso | undefined;
  /** Precisa ser estável, como a função de um useState. */
  aoFechar: (aviso: undefined) => void;
};

/**
 * Resultado de uma ação que não troca de tela, visível em qualquer ponto da rolagem. O de
 * sucesso some sozinho; o de erro fica até a pessoa fechar ou agir de novo.
 */
export function AvisoFlutuante({ aviso, aoFechar }: AvisoFlutuanteProps) {
  useEffect(() => {
    if (!aviso || aviso.isErro) return;
    const espera = setTimeout(() => aoFechar(undefined), DURACAO_MS);
    return () => clearTimeout(espera);
  }, [aviso, aoFechar]);

  // Ao sair da tela, que o Next só oculta: o aviso não reaparece na volta.
  useLayoutEffect(() => () => aoFechar(undefined), [aoFechar]);

  const Icone = aviso?.isErro ? TriangleAlert : CircleCheck;
  // A região existe antes do texto para o leitor de tela anunciar a mudança.
  return (
    <div
      role={aviso?.isErro ? undefined : "status"}
      className="pointer-events-none fixed inset-x-4 bottom-4 z-20 flex justify-center"
    >
      {aviso && (
        <div
          className={cn(
            "pointer-events-auto flex max-w-lg items-center gap-2 rounded-md py-2 pr-2 pl-4 text-sm font-semibold text-background shadow-lg",
            aviso.isErro ? "bg-destructive" : "bg-foreground",
          )}
        >
          <Icone aria-hidden className="size-5 shrink-0" />
          <p role={aviso.isErro ? "alert" : undefined}>{aviso.texto}</p>
          <button
            type="button"
            aria-label="Fechar aviso"
            onClick={() => aoFechar(undefined)}
            className="rounded p-2 hover:bg-background/15 focus-visible:outline-2 focus-visible:outline-background"
          >
            <X aria-hidden className="size-4" />
          </button>
        </div>
      )}
    </div>
  );
}
