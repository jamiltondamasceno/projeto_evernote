import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";

import { obterUsuario } from "@/lib/auth/sessao";

import { ConteudoBarra } from "./ConteudoBarra";
import { MenuCelular } from "./MenuCelular";

/**
 * Barra lateral e área principal das telas logadas. Não protege nada: cada página
 * continua chamando exigirUsuario().
 */
export function MolduraPainel({ children }: { children: React.ReactNode }) {
  const nome = (
    <Suspense fallback={<span className="block h-5 w-32 animate-pulse rounded bg-foreground/10 motion-reduce:animate-none" />}>
      <NomeUsuario />
    </Suspense>
  );
  return (
    <div className="flex flex-1 flex-col md:flex-row">
      <header className="flex items-center justify-between gap-3 bg-cream px-4 py-3 md:hidden">
        <Logo />
        <MenuCelular>
          <ConteudoBarra nome={nome} />
        </MenuCelular>
      </header>
      <aside className="hidden w-64 shrink-0 flex-col gap-6 bg-cream p-5 md:sticky md:top-0 md:flex md:h-dvh md:overflow-y-auto">
        <Logo />
        <ConteudoBarra nome={nome} />
      </aside>
      <main className="flex min-w-0 flex-1 flex-col px-4 py-6 sm:px-8 md:py-10">{children}</main>
    </div>
  );
}

function Logo() {
  return (
    <Link href="/anotacoes" className="self-start">
      <Image src="/images/logo.svg" alt="Evernote" width={179} height={44} loading="eager" className="h-8 w-auto" />
    </Link>
  );
}

async function NomeUsuario() {
  // Com a api fora do ar, a barra fica sem o nome e continua funcionando; o aviso é da página.
  const usuario = await obterUsuario().catch(() => null);
  return usuario?.nome;
}
