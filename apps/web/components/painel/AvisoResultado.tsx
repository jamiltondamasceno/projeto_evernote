"use client";

import { CircleCheck } from "lucide-react";
import { useEffect, useState } from "react";

import { COOKIE_AVISO, lerAviso } from "@/lib/avisos";

/** Mostra uma única vez o aviso deixado por avisar() na ação que trouxe a pessoa até aqui. */
export function AvisoResultado() {
  const [texto, setTexto] = useState<string | null>(null);

  // Roda também quando o Next volta a mostrar a tela, que ele só tinha ocultado.
  useEffect(() => {
    // Fora do efeito síncrono: no modo estrito o React o executa duas vezes, e a primeira
    // apagaria o cookie antes de a segunda ler.
    const espera = setTimeout(() => {
      setTexto(lerAviso(document.cookie));
      document.cookie = `${COOKIE_AVISO}=; path=/; max-age=0`;
    });
    return () => {
      clearTimeout(espera);
      setTexto(null);
    };
  }, []);

  // A região existe antes do texto para o leitor de tela anunciar a mudança.
  return (
    <div role="status">
      {texto && (
        <p className="mb-6 flex items-center gap-2 rounded-md bg-brand/15 px-4 py-3 text-sm font-semibold">
          <CircleCheck aria-hidden className="size-5" />
          {texto}
        </p>
      )}
    </div>
  );
}
