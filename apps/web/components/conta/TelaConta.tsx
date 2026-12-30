import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { obterUsuario } from "@/lib/auth/sessao";

type TelaContaProps = {
  titulo: string;
  /** Pergunta e link para a outra tela (login ou cadastro). */
  alternativa: { pergunta: string; textoLink: string; href: string };
  children: React.ReactNode;
};

/** Moldura das telas de login e cadastro: logo e formulário centralizados. */
export function TelaConta({ titulo, alternativa, children }: TelaContaProps) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center bg-cream px-4 py-10 sm:px-6">
      {/* Fora do formulário: a tela aparece na hora e só a verificação espera a sessão. */}
      <Suspense fallback={null}>
        <RedirecionamentoLogado />
      </Suspense>
      <Link href="/">
        <Image src="/images/logo.svg" alt="Evernote" width={179} height={44} loading="eager" className="h-10 w-auto" />
      </Link>
      <div className="mt-8 w-full max-w-sm rounded-xl bg-background p-6 sm:p-8">
        <h1 className="mb-6 text-center text-3xl font-semibold tracking-tighter">{titulo}</h1>
        {children}
      </div>
      <p className="mt-6 text-center">
        {alternativa.pergunta}{" "}
        <Link href={alternativa.href} className="whitespace-nowrap underline underline-offset-4 hover:text-brand">
          {alternativa.textoLink}
        </Link>
      </p>
    </main>
  );
}

async function RedirecionamentoLogado() {
  if (await obterUsuario()) redirect("/anotacoes");
  return null;
}
