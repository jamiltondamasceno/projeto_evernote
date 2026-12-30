import Image from "next/image";
import Link from "next/link";

import { BotaoLink } from "./BotaoLink";

export function Destaque() {
  return (
    <section className="bg-cream px-4 pt-14 text-center sm:px-6 sm:pt-20">
      <h1 className="text-5xl font-semibold tracking-tighter text-balance sm:text-6xl lg:text-7xl">
        Seu segundo cérebro
      </h1>
      <p className="mx-auto mt-6 max-w-2xl text-lg text-pretty sm:text-xl">
        Lembre-se de tudo e encare qualquer projeto com suas notas, tarefas e agenda, tudo em um só
        lugar.
      </p>
      <BotaoLink href="/cadastro" className="mt-8 px-10 py-4 text-lg">
        Experimente grátis
      </BotaoLink>
      <p className="mt-6">
        Já possui uma conta?{" "}
        <Link href="/entrar" className="underline underline-offset-4 hover:text-brand">
          Faça login
        </Link>
      </p>
      <Image
        src="/images/feature-organize.png"
        alt="Cadernos, etiquetas e tarefas organizados no aplicativo"
        width={1120}
        height={991}
        loading="eager"
        fetchPriority="high"
        sizes="(min-width: 640px) 576px, 100vw"
        className="mx-auto mt-8 h-auto w-full max-w-xl"
      />
    </section>
  );
}
