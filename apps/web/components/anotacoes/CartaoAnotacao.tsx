import type { AnotacaoResumida } from "@app/shared";
import { CircleCheck } from "lucide-react";

import { formatarData } from "@/lib/formatar-data";

export function CartaoAnotacao({ titulo, resumo, concluida, criadoEm }: AnotacaoResumida) {
  return (
    <article className="flex h-full flex-col gap-2 rounded-xl border border-foreground/15 p-4 sm:p-5">
      <h2 className="font-semibold wrap-anywhere">{titulo}</h2>
      {resumo && <p className="line-clamp-2 text-sm wrap-anywhere text-foreground/75">{resumo}</p>}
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
