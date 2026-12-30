"use client";

import { TAMANHO_MAXIMO_BUSCA } from "@app/shared";
import { Search } from "lucide-react";
import Form from "next/form";
import { useEffect, useId, useRef } from "react";

/** Leva a busca para a URL (/anotacoes?busca=...). */
export function BuscaForm({ busca = "" }: { busca?: string }) {
  const id = useId();
  const campo = useRef<HTMLInputElement>(null);

  const buscaNoCampo = useRef(busca);

  // Voltar no navegador ou limpar a busca muda a URL sem recriar o campo. Na primeira vez
  // não mexe nele: a pessoa pode ter digitado antes de a página terminar de carregar.
  useEffect(() => {
    const elemento = campo.current;
    if (elemento && buscaNoCampo.current !== busca) elemento.value = busca;
    buscaNoCampo.current = busca;
    // Ao sair da tela, que o Next só oculta, descarta o que foi digitado e não buscado.
    return () => {
      if (elemento) elemento.value = busca;
    };
  }, [busca]);

  return (
    <Form action="/anotacoes" role="search" className="relative w-full sm:max-w-sm">
      <label htmlFor={id} className="sr-only">
        Buscar pelo título
      </label>
      <input
        ref={campo}
        id={id}
        type="search"
        name="busca"
        defaultValue={busca}
        maxLength={TAMANHO_MAXIMO_BUSCA}
        placeholder="Buscar pelo título"
        autoComplete="off"
        className="w-full rounded-md border border-foreground/50 bg-background py-2.5 pr-12 pl-3 text-base outline-offset-2 placeholder:text-foreground/60 focus-visible:outline-2 focus-visible:outline-foreground"
      />
      <button
        type="submit"
        aria-label="Buscar"
        className="absolute inset-y-1 right-1 rounded px-2.5 hover:bg-foreground/5 focus-visible:outline-2 focus-visible:outline-foreground"
      >
        <Search aria-hidden className="size-5" />
      </button>
    </Form>
  );
}
