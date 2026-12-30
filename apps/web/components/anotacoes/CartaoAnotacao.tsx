import type { AnotacaoResumida } from "@app/shared";
import Image from "next/image";
import Link from "next/link";

import { enderecoImagem } from "@/lib/anotacoes/endereco-imagem";
import { formatarData } from "@/lib/formatar-data";
import { cn } from "@/lib/utils";

import { SeloConcluida } from "./SeloConcluida";
import { TextoDestacado } from "./TextoDestacado";

type CartaoAnotacaoProps = {
  anotacao: AnotacaoResumida;
  aoConcluir: (concluida: boolean) => void;
};

/**
 * O link do título cobre o card inteiro, e a caixa fica acima dele: os dois são vizinhos, nunca
 * um dentro do outro.
 */
export function CartaoAnotacao({ anotacao, aoConcluir }: CartaoAnotacaoProps) {
  const { id, titulo, destaquesTitulo, resumo, destaquesResumo, concluida, criadoEm } = anotacao;
  const imagem = enderecoImagem(anotacao);
  return (
    <article className="relative flex h-full gap-1 rounded-xl border border-foreground/15 p-4 transition-colors hover:bg-foreground/3 sm:p-5">
      {/* A folga em volta da caixa aumenta a área de toque. */}
      <label className="relative z-10 -mt-2.5 -ml-3 flex size-11 shrink-0 cursor-pointer items-center justify-center">
        <input
          type="checkbox"
          aria-label={`Concluída: ${titulo}`}
          checked={concluida}
          onChange={(evento) => aoConcluir(evento.currentTarget.checked)}
          className="size-5 cursor-pointer accent-foreground outline-offset-2 focus-visible:outline-2 focus-visible:outline-foreground"
        />
      </label>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1 space-y-2">
            <h2 className="font-semibold wrap-anywhere">
              <Link
                href={`/anotacoes/${id}`}
                className={cn(
                  "outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:outline-2 focus-visible:after:outline-foreground",
                  concluida && "line-through",
                )}
              >
                <TextoDestacado texto={titulo} destaques={destaquesTitulo} />
              </Link>
            </h2>
            {resumo && (
              <p className="line-clamp-2 text-sm wrap-anywhere text-foreground/75">
                <TextoDestacado texto={resumo} destaques={destaquesResumo} />
              </p>
            )}
          </div>
          {imagem && (
            // unoptimized: o otimizador do Next guardaria a imagem em um cache comum a todos.
            <Image
              src={imagem}
              alt={`Imagem da anotação ${titulo}`}
              width={80}
              height={80}
              unoptimized
              className="size-20 shrink-0 rounded-md bg-foreground/5 object-cover text-xs"
            />
          )}
        </div>
        <div className="mt-auto flex flex-wrap items-center gap-3 pt-1 text-sm text-foreground/75">
          <time dateTime={criadoEm}>{formatarData(criadoEm)}</time>
          {concluida && <SeloConcluida />}
        </div>
      </div>
    </article>
  );
}
