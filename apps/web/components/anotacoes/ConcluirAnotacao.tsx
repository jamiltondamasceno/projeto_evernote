"use client";

import { CircleCheck, RotateCcw } from "lucide-react";
import { unstable_rethrow, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { ESTILO_BOTAO_SECUNDARIO } from "@/components/estilo-botao";
import { type Aviso, AvisoFlutuante } from "@/components/painel/AvisoFlutuante";
import { definirConclusao } from "@/lib/anotacoes/acoes";
import { avisoDaConclusao } from "@/lib/anotacoes/aviso-conclusao";
import { ERRO_AO_CONCLUIR } from "@/lib/anotacoes/estado-formulario";
import { cn } from "@/lib/utils";

/** Conclui ou reabre a anotação na tela dela. */
export function ConcluirAnotacao({ id, concluida }: { id: string; concluida: boolean }) {
  const router = useRouter();
  const [aviso, setAviso] = useState<Aviso>();
  const [isSalvando, iniciar] = useTransition();

  // Ao voltar ou avançar no navegador, o Next reexibe a tela que tinha ocultado. A anotação
  // pode ter sido concluída no painel nesse meio-tempo.
  const isJaExibida = useRef(false);
  useEffect(() => {
    if (isJaExibida.current) router.refresh();
    isJaExibida.current = true;
  }, [router]);

  const alternar = () => {
    if (isSalvando) return;
    setAviso(undefined);
    iniciar(async () => {
      const { erro } = await definirConclusao(id, !concluida).catch((error: unknown) => {
        unstable_rethrow(error); // sessão encerrada: o Next leva a /entrar
        return { erro: ERRO_AO_CONCLUIR };
      });
      setAviso(avisoDaConclusao(!concluida, erro));
      // Traz o selo e a data de edição novos, e descarta o painel guardado para o "voltar".
      if (!erro) router.refresh();
    });
  };

  const Icone = concluida ? RotateCcw : CircleCheck;
  return (
    <>
      {/* aria-disabled mantém o foco no botão enquanto salva. */}
      <button
        type="button"
        aria-disabled={isSalvando}
        onClick={alternar}
        className={cn(ESTILO_BOTAO_SECUNDARIO, "aria-disabled:opacity-60")}
      >
        <Icone aria-hidden className="size-4" />
        {concluida ? "Reabrir" : "Concluir"}
      </button>
      <AvisoFlutuante aviso={aviso} aoFechar={setAviso} />
    </>
  );
}
