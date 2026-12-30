"use client";

import { useActionState, useEffect, useRef } from "react";

import { ESTILO_BOTAO } from "@/components/estilo-botao";
import type { EstadoFormulario } from "@/lib/auth/estado-formulario";
import { cn } from "@/lib/utils";

import { CampoTexto } from "./CampoTexto";

type ContaFormProps = {
  acao: (anterior: EstadoFormulario, formData: FormData) => Promise<EstadoFormulario>;
  textoBotao: string;
  /** Cadastro pede também o nome e uma senha nova. */
  isCadastro?: boolean;
};

export function ContaForm({ acao, textoBotao, isCadastro = false }: ContaFormProps) {
  const [{ erros, mensagem, valores }, enviar, isEnviando] = useActionState(acao, {});
  const formulario = useRef<HTMLFormElement>(null);

  // Leva o foco ao primeiro campo com erro.
  useEffect(() => {
    if (erros) formulario.current?.querySelector<HTMLInputElement>("[aria-invalid]")?.focus();
  }, [erros]);

  // noValidate: as mensagens vêm do nosso schema, em português, e não do navegador.
  return (
    <form ref={formulario} action={enviar} noValidate className="space-y-5">
      {mensagem && (
        <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2.5 text-sm">
          {mensagem}
        </p>
      )}
      {isCadastro && (
        <CampoTexto rotulo="Nome" name="nome" autoComplete="name" defaultValue={valores?.nome} erro={erros?.nome} />
      )}
      <CampoTexto
        rotulo="E-mail"
        name="email"
        type="email"
        autoComplete="email"
        defaultValue={valores?.email}
        erro={erros?.email}
      />
      <CampoTexto
        rotulo="Senha"
        name="senha"
        type="password"
        autoComplete={isCadastro ? "new-password" : "current-password"}
        erro={erros?.senha}
      />
      <button type="submit" disabled={isEnviando} className={cn(ESTILO_BOTAO, "w-full py-3 disabled:opacity-60")}>
        {textoBotao}
      </button>
    </form>
  );
}
