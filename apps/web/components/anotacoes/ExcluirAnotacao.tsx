"use client";

import { Trash2 } from "lucide-react";
import { unstable_rethrow } from "next/navigation";
import { useId, useLayoutEffect, useRef, useState, useTransition } from "react";

import { ESTILO_BOTAO, ESTILO_BOTAO_SECUNDARIO } from "@/components/estilo-botao";
import { excluirAnotacao } from "@/lib/anotacoes/acoes";
import { ERRO_AO_EXCLUIR } from "@/lib/anotacoes/estado-formulario";
import { cn } from "@/lib/utils";

/**
 * Botão de excluir e a confirmação. O <dialog> modal do navegador já prende o foco, fecha com
 * Esc e devolve o foco ao botão que o abriu.
 */
export function ExcluirAnotacao({ id, titulo }: { id: string; titulo: string }) {
  const idDialogo = useId();
  const dialogo = useRef<HTMLDialogElement>(null);
  const [erro, setErro] = useState<string>();
  const [isExcluindo, iniciar] = useTransition();

  // Ao navegar, o Next só oculta a tela. Um diálogo que ficasse aberto nela continuaria
  // bloqueando a página seguinte.
  useLayoutEffect(() => {
    const elemento = dialogo.current;
    return () => elemento?.close();
  }, []);

  const abrir = () => {
    setErro(undefined);
    dialogo.current?.showModal();
  };
  const fechar = () => {
    if (!isExcluindo) dialogo.current?.close();
  };
  const excluir = () => {
    if (isExcluindo) return;
    setErro(undefined);
    iniciar(async () => {
      const resultado = await excluirAnotacao(id).catch((error: unknown) => {
        unstable_rethrow(error); // excluiu: o Next leva ao painel
        return { erro: ERRO_AO_EXCLUIR };
      });
      setErro(resultado?.erro);
    });
  };

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={abrir}
        className={cn(ESTILO_BOTAO_SECUNDARIO, "border-destructive text-destructive hover:bg-destructive/5")}
      >
        <Trash2 aria-hidden className="size-4" />
        Excluir
      </button>
      <dialog
        ref={dialogo}
        aria-labelledby={`${idDialogo}-titulo`}
        aria-describedby={`${idDialogo}-texto`}
        onCancel={(evento) => {
          // Fechar no meio da exclusão esconderia o resultado dela.
          if (isExcluindo) evento.preventDefault();
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl bg-background p-6 text-foreground backdrop:bg-foreground/50"
      >
        <h2 id={`${idDialogo}-titulo`} className="text-xl font-semibold tracking-tight">
          Excluir anotação?
        </h2>
        <p id={`${idDialogo}-texto`} className="mt-2 wrap-anywhere">
          “{titulo}” vai sair do seu painel. Não dá para desfazer.
        </p>
        {erro && (
          <p role="alert" className="mt-4 rounded-md bg-destructive/10 px-3 py-2.5 text-sm">
            {erro}
          </p>
        )}
        {/* Cancelar vem primeiro para receber o foco: um Enter sem querer não exclui nada. */}
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button
            type="button"
            aria-disabled={isExcluindo}
            onClick={fechar}
            className={cn(ESTILO_BOTAO_SECUNDARIO, "aria-disabled:opacity-60")}
          >
            Cancelar
          </button>
          <button
            type="button"
            aria-disabled={isExcluindo}
            onClick={excluir}
            className={cn(
              ESTILO_BOTAO,
              "bg-destructive hover:bg-destructive/85 focus-visible:bg-destructive aria-disabled:opacity-60",
            )}
          >
            {isExcluindo ? "Excluindo…" : "Excluir anotação"}
          </button>
        </div>
      </dialog>
    </>
  );
}
