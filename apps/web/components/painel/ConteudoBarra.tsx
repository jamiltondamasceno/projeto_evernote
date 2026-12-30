import { LogOut, NotebookText, Plus } from "lucide-react";
import Link from "next/link";

import { sair } from "@/lib/auth/acoes";

const ESTILO_ITEM =
  "flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-semibold outline-offset-2 hover:bg-foreground/5 focus-visible:outline-2 focus-visible:outline-foreground";

/** O que a barra lateral e o menu do celular têm em comum. */
export function ConteudoBarra({ nome }: { nome: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col gap-6">
      <Link
        href="/anotacoes/nova"
        className="flex items-center justify-center gap-2 rounded-md bg-brand px-4 py-2.5 text-sm font-semibold text-foreground outline-offset-2 transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-foreground"
      >
        <Plus aria-hidden className="size-5" />
        Nova anotação
      </Link>
      <nav aria-label="Principal">
        <Link href="/anotacoes" aria-current="true" className={`${ESTILO_ITEM} bg-foreground/8`}>
          <NotebookText aria-hidden className="size-5" />
          Anotações
        </Link>
      </nav>
      <div className="mt-auto space-y-1 border-t border-foreground/15 pt-4">
        <div className="px-3 py-1 text-sm wrap-anywhere">{nome}</div>
        <form action={sair}>
          <button type="submit" className={ESTILO_ITEM}>
            <LogOut aria-hidden className="size-5" />
            Sair
          </button>
        </form>
      </div>
    </div>
  );
}
