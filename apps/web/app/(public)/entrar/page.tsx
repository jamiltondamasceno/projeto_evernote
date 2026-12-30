import type { Metadata } from "next";

import { ContaForm } from "@/components/conta/ContaForm";
import { TelaConta } from "@/components/conta/TelaConta";
import { entrar } from "@/lib/auth/acoes";

export const metadata: Metadata = { title: "Entrar | Projeto Evernote" };

export default function EntrarPage() {
  return (
    <TelaConta
      titulo="Entrar"
      alternativa={{ pergunta: "Ainda não possui uma conta?", textoLink: "Cadastre-se", href: "/cadastro" }}
    >
      <ContaForm acao={entrar} textoBotao="Entrar" />
    </TelaConta>
  );
}
