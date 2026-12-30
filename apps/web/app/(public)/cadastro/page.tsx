import type { Metadata } from "next";

import { ContaForm } from "@/components/conta/ContaForm";
import { TelaConta } from "@/components/conta/TelaConta";
import { cadastrar } from "@/lib/auth/acoes";

export const metadata: Metadata = { title: "Cadastro | Projeto Evernote" };

export default function CadastroPage() {
  return (
    <TelaConta
      titulo="Criar conta"
      alternativa={{ pergunta: "Já possui uma conta?", textoLink: "Faça login", href: "/entrar" }}
    >
      <ContaForm acao={cadastrar} textoBotao="Cadastrar" isCadastro />
    </TelaConta>
  );
}
