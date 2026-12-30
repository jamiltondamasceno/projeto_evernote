import type { Anotacao } from "@app/shared";
import { Pencil } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { ESTILO_BOTAO } from "@/components/estilo-botao";
import { enderecoImagem } from "@/lib/anotacoes/endereco-imagem";
import { formatarDataHora } from "@/lib/formatar-data";
import { cn } from "@/lib/utils";

import { ConcluirAnotacao } from "./ConcluirAnotacao";
import { ExcluirAnotacao } from "./ExcluirAnotacao";
import { SeloConcluida } from "./SeloConcluida";

export function DetalheAnotacao({ anotacao }: { anotacao: Anotacao }) {
  const { id, titulo, descricao, concluida, criadoEm, atualizadoEm } = anotacao;
  const imagem = enderecoImagem(anotacao);
  return (
    <article className="mt-4">
      <h1
        className={cn(
          "text-3xl font-semibold tracking-tighter wrap-anywhere sm:text-4xl",
          concluida && "line-through decoration-2",
        )}
      >
        {titulo}
      </h1>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-foreground/75">
        {concluida && <SeloConcluida />}
        <p>
          Criada em <time dateTime={criadoEm}>{formatarDataHora(criadoEm)}</time>
        </p>
        <p>
          Última edição em <time dateTime={atualizadoEm}>{formatarDataHora(atualizadoEm)}</time>
        </p>
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href={`/anotacoes/${id}/editar`} className={cn(ESTILO_BOTAO, "gap-2")}>
          <Pencil aria-hidden className="size-4" />
          Editar
        </Link>
        <ConcluirAnotacao id={id} concluida={concluida} />
        <ExcluirAnotacao id={id} titulo={titulo} />
      </div>
      {imagem && (
        // unoptimized: o otimizador do Next guardaria a imagem em um cache comum a todos.
        <Image
          src={imagem}
          alt={`Imagem da anotação ${titulo}`}
          width={1200}
          height={900}
          unoptimized
          loading="eager"
          className="mt-8 h-auto max-h-[70vh] w-auto max-w-full rounded-xl border border-foreground/15 object-contain"
        />
      )}
      {descricao ? (
        <p className="mt-8 text-base leading-relaxed wrap-anywhere whitespace-pre-wrap">{descricao}</p>
      ) : (
        <p className="mt-8 text-foreground/75">Sem descrição.</p>
      )}
    </article>
  );
}
