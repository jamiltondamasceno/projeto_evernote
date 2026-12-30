"use client";

import { createContext, useContext, useEffect, useState } from "react";

const Anunciar = createContext<(texto: string) => void>(() => {});

/**
 * Fala o resultado da lista aos leitores de tela. Fica em volta da lista, que é recriada a cada
 * busca: uma região criada já com o texto não costuma ser anunciada.
 */
export function AnuncioResultado({ children }: { children: React.ReactNode }) {
  const [texto, setTexto] = useState("");
  return (
    <Anunciar value={setTexto}>
      <p role="status" className="sr-only">
        {texto}
      </p>
      {children}
    </Anunciar>
  );
}

/** Texto a anunciar enquanto o componente está na tela. */
export function useAnuncio(texto: string) {
  const anunciar = useContext(Anunciar);
  useEffect(() => {
    anunciar(texto);
    // Esvaziar antes do próximo faz o mesmo total ser anunciado de novo em outra busca.
    return () => anunciar("");
  }, [anunciar, texto]);
}
