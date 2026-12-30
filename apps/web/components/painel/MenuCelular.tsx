"use client";

import { Menu, X } from "lucide-react";
import { useId, useLayoutEffect, useRef, useState } from "react";

const ESTILO_BOTAO_ICONE =
  "rounded-md p-2 outline-offset-2 hover:bg-foreground/5 focus-visible:outline-2 focus-visible:outline-foreground";

/**
 * Menu recolhido. O <dialog> modal do navegador já prende o foco dentro do menu, fecha
 * com Esc e devolve o foco ao botão que o abriu.
 */
export function MenuCelular({ children }: { children: React.ReactNode }) {
  const id = useId();
  const dialogo = useRef<HTMLDialogElement>(null);
  const [isAberto, setIsAberto] = useState(false);

  // Ao navegar, o Next só oculta a tela. Um diálogo que ficasse aberto nela continuaria
  // bloqueando a página seguinte.
  useLayoutEffect(() => {
    const elemento = dialogo.current;
    return () => elemento?.close();
  }, []);

  const fechar = () => dialogo.current?.close();
  const abrir = () => {
    dialogo.current?.showModal();
    setIsAberto(true);
  };

  return (
    <>
      <button
        type="button"
        aria-label="Abrir menu"
        aria-haspopup="dialog"
        aria-expanded={isAberto}
        aria-controls={id}
        onClick={abrir}
        className={ESTILO_BOTAO_ICONE}
      >
        <Menu aria-hidden className="size-6" />
      </button>
      <dialog
        ref={dialogo}
        id={id}
        aria-label="Menu"
        onClose={() => setIsAberto(false)}
        onClick={(evento) => {
          const alvo = evento.target as Element;
          // Clique fora do menu (no fundo escurecido) ou em um link dele.
          if (alvo === dialogo.current || alvo.closest("a")) fechar();
        }}
        className="m-0 h-dvh max-h-none w-72 max-w-[85vw] overscroll-contain bg-cream backdrop:bg-foreground/50"
      >
        <div className="flex min-h-full flex-col gap-4 p-5">
          <button type="button" aria-label="Fechar menu" onClick={fechar} className={`self-end ${ESTILO_BOTAO_ICONE}`}>
            <X aria-hidden className="size-6" />
          </button>
          {children}
        </div>
      </dialog>
    </>
  );
}
