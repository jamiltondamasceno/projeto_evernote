import type { AnotacaoResumida } from "@app/shared";
import { CircleCheck } from "lucide-react";
import Image from "next/image";

import { formatarData } from "@/lib/formatar-data";

export function CartaoAnotacao({ id, titulo, resumo, concluida, temImagem, criadoEm }: AnotacaoResumida) {
  return (
    <article className="flex h-full flex-col gap-2 rounded-xl border border-foreground/15 p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1 space-y-2">
          <h2 className="font-semibold wrap-anywhere">{titulo}</h2>
          {resumo && <p className="line-clamp-2 text-sm wrap-anywhere text-foreground/75">{resumo}</p>}
        </div>
        {temImagem && (
          // unoptimized: o otimizador do Next guardaria a imagem em um cache comum a todos.
          <Image
            src={`/anotacoes/${id}/imagem`}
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
        {concluida && (
          <span className="inline-flex items-center gap-1 rounded-full bg-brand/15 px-2.5 py-0.5 font-semibold text-foreground">
            <CircleCheck aria-hidden className="size-4" />
            Concluída
          </span>
        )}
      </div>
    </article>
  );
}
