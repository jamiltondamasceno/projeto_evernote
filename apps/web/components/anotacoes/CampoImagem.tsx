"use client";

import { TIPOS_IMAGEM } from "@app/shared";
import { Trash2, Undo2 } from "lucide-react";
import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";

import { ESTILO_BOTAO_SECUNDARIO } from "@/components/estilo-botao";
import { ESTILO_CAMPO } from "@/components/estilo-campo";
import type { EstadoAnotacao } from "@/lib/anotacoes/estado-formulario";
import { validarImagem } from "@/lib/anotacoes/validar-imagem";
import { cn } from "@/lib/utils";

type Escolha = {
  nome: string;
  /** Endereço temporário da prévia; ausente se o arquivo não puder ser enviado. */
  previa?: string;
  erro?: string;
};

type CampoImagemProps = {
  erros?: EstadoAnotacao["erros"];
  /** Endereço da imagem já salva, na edição. */
  imagemAtual?: string;
};

/**
 * Escolha da imagem, com prévia. O arquivo fica no próprio campo, que o formulário envia. Na
 * edição, `removerImagem` só vai junto quando a pessoa remove a imagem salva sem pôr outra.
 */
export function CampoImagem({ erros, imagemAtual }: CampoImagemProps) {
  const id = useId();
  const campo = useRef<HTMLInputElement>(null);
  const [escolha, setEscolha] = useState<Escolha>();
  const [isAtualRemovida, setIsAtualRemovida] = useState(false);
  // Erros de um envio valem para a imagem enviada: trocar ou remover a imagem os encerra.
  const [errosEncerrados, setErrosEncerrados] = useState<EstadoAnotacao["erros"]>();
  const erro = escolha?.erro ?? (erros === errosEncerrados ? undefined : erros?.imagem);

  const previa = escolha?.previa;
  useEffect(() => {
    if (previa) return () => URL.revokeObjectURL(previa);
  }, [previa]);

  const aoEscolher = (arquivo: File | undefined) => {
    setErrosEncerrados(erros);
    if (!arquivo) return setEscolha(undefined);
    setIsAtualRemovida(false);
    const erroDoArquivo = validarImagem(arquivo);
    setEscolha({
      nome: arquivo.name,
      erro: erroDoArquivo,
      previa: erroDoArquivo ? undefined : URL.createObjectURL(arquivo),
    });
  };

  const descartarEscolha = () => {
    if (!campo.current) return;
    campo.current.value = "";
    aoEscolher(undefined);
    campo.current.focus();
  };

  // O que a pessoa vê abaixo do campo: a escolha nova tem prioridade sobre a imagem salva.
  const imagemSalva = !escolha && !isAtualRemovida ? imagemAtual : undefined;
  const visivel = previa
    ? { src: previa, alt: `Prévia de ${escolha?.nome}` }
    : imagemSalva && { src: imagemSalva, alt: "Imagem atual" };

  return (
    <div>
      <label htmlFor={id} className="text-sm font-semibold">
        Imagem (opcional)
      </label>
      <input
        ref={campo}
        id={id}
        type="file"
        name="imagem"
        accept={TIPOS_IMAGEM.join(",")}
        aria-invalid={erro ? true : undefined}
        aria-describedby={erro ? `${id}-ajuda ${id}-erro` : `${id}-ajuda`}
        onChange={(evento) => aoEscolher(evento.currentTarget.files?.[0])}
        className={cn(
          ESTILO_CAMPO,
          "text-sm file:mr-3 file:rounded file:bg-foreground/8 file:px-3 file:py-1.5 file:font-semibold",
        )}
      />
      <p id={`${id}-ajuda`} className="mt-1.5 text-sm text-foreground/75">
        JPG, PNG ou WebP, até 5 MB.
      </p>
      {erro && (
        <p id={`${id}-erro`} role="alert" className="mt-1.5 text-sm text-destructive">
          {erro}
        </p>
      )}
      {isAtualRemovida && (
        <>
          <input type="hidden" name="removerImagem" value="true" />
          <p role="status" className="mt-3 text-sm">
            A imagem atual será removida ao salvar.
          </p>
        </>
      )}
      {(escolha || imagemAtual) && (
        <div className="mt-3 flex flex-col items-start gap-3">
          {visivel && (
            <Image
              src={visivel.src}
              alt={visivel.alt}
              width={640}
              height={480}
              unoptimized
              className="max-h-72 w-auto max-w-full rounded-md border border-foreground/15 object-contain"
            />
          )}
          <button
            type="button"
            onClick={escolha ? descartarEscolha : () => setIsAtualRemovida(!isAtualRemovida)}
            className={cn(ESTILO_BOTAO_SECUNDARIO, "px-3 py-2")}
          >
            {imagemAtual && (escolha || isAtualRemovida) ? (
              <>
                <Undo2 aria-hidden className="size-4" />
                Manter a imagem atual
              </>
            ) : (
              <>
                <Trash2 aria-hidden className="size-4" />
                Remover imagem
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
