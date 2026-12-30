"use client";

import { TIPOS_IMAGEM } from "@app/shared";
import { Trash2 } from "lucide-react";
import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";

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

/** Escolha da imagem, com prévia. O arquivo fica no próprio campo, que o formulário envia. */
export function CampoImagem({ erros }: { erros?: EstadoAnotacao["erros"] }) {
  const id = useId();
  const campo = useRef<HTMLInputElement>(null);
  const [escolha, setEscolha] = useState<Escolha>();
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
    const erroDoArquivo = validarImagem(arquivo);
    setEscolha({
      nome: arquivo.name,
      erro: erroDoArquivo,
      previa: erroDoArquivo ? undefined : URL.createObjectURL(arquivo),
    });
  };

  const remover = () => {
    if (!campo.current) return;
    campo.current.value = "";
    aoEscolher(undefined);
    campo.current.focus();
  };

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
      {escolha && (
        <div className="mt-3 flex flex-col items-start gap-3">
          {previa && (
            <Image
              src={previa}
              alt={`Prévia de ${escolha.nome}`}
              width={640}
              height={480}
              unoptimized
              className="max-h-72 w-auto max-w-full rounded-md border border-foreground/15 object-contain"
            />
          )}
          <button
            type="button"
            onClick={remover}
            className="inline-flex items-center gap-2 rounded-md border border-foreground/50 px-3 py-2 text-sm font-semibold hover:bg-foreground/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
          >
            <Trash2 aria-hidden className="size-4" />
            Remover imagem
          </button>
        </div>
      )}
    </div>
  );
}
