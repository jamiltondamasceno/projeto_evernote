import Image from "next/image";
import Link from "next/link";

import { BotaoLink } from "./BotaoLink";

export function Cabecalho() {
  return (
    <header className="sticky top-0 z-10 bg-cream">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="shrink-0">
          <Image
            src="/images/logo.svg"
            alt="Evernote"
            width={179}
            height={44}
            loading="eager"
            className="h-6 w-auto min-[360px]:h-8 sm:h-10"
          />
        </Link>
        <nav aria-label="Conta" className="flex items-center gap-2 sm:gap-3">
          <BotaoLink href="/entrar" className="px-3 min-[360px]:px-3.5 sm:px-5">
            Entrar
          </BotaoLink>
          <BotaoLink href="/cadastro" className="px-3 min-[360px]:px-3.5 sm:px-5">
            Cadastrar
          </BotaoLink>
        </nav>
      </div>
    </header>
  );
}
