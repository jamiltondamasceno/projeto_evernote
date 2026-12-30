"use server";

import { cadastroSchema, CommonErrorCode, loginSchema, tokenSessaoSchema } from "@app/shared";
import { redirect } from "next/navigation";
import type { z } from "zod";

import { ApiRequestError, apiFetch } from "@/lib/api/client";

import type { CampoConta, EstadoFormulario } from "./estado-formulario";
import { encerrarSessao, iniciarSessao, obterIpCliente } from "./sessao";

const ERRO_INESPERADO = "Não foi possível concluir agora. Tente de novo em instantes.";

export async function cadastrar(_anterior: EstadoFormulario, formData: FormData): Promise<EstadoFormulario> {
  return autenticar("/autenticacao/cadastro", cadastroSchema, formData);
}

export async function entrar(_anterior: EstadoFormulario, formData: FormData): Promise<EstadoFormulario> {
  return autenticar("/autenticacao/login", loginSchema, formData);
}

export async function sair(): Promise<void> {
  await encerrarSessao();
  redirect("/entrar");
}

async function autenticar(rota: string, schema: z.ZodType, formData: FormData): Promise<EstadoFormulario> {
  // Devolvidos para a pessoa não digitar de novo. A senha nunca volta ao navegador.
  const valores = { nome: textoDe(formData, "nome"), email: textoDe(formData, "email") };

  const dados = schema.safeParse(Object.fromEntries(formData));
  if (!dados.success) {
    const erros = dados.error.issues.map((i) => ({ path: i.path.join("."), message: i.message }));
    return { valores, erros: errosPorCampo(erros) };
  }

  try {
    const { token } = await apiFetch(rota, tokenSessaoSchema, {
      method: "POST",
      body: dados.data,
      clientIp: await obterIpCliente(),
    });
    await iniciarSessao(token);
  } catch (error) {
    return { valores, ...estadoDoErro(error) };
  }
  redirect("/anotacoes");
}

function textoDe(formData: FormData, campo: CampoConta): string | undefined {
  const valor = formData.get(campo);
  return typeof valor === "string" ? valor : undefined;
}

/** Fica só a primeira mensagem de cada campo. */
function errosPorCampo(detalhes: { path: string; message: string }[]): EstadoFormulario["erros"] {
  return Object.fromEntries(detalhes.toReversed().map((d) => [d.path, d.message]));
}

function estadoDoErro(error: unknown): EstadoFormulario {
  if (!(error instanceof ApiRequestError) || error.status >= 500) {
    console.error("Falha ao chamar a api:", error instanceof Error ? error.name : "erro desconhecido");
    return { mensagem: ERRO_INESPERADO };
  }
  if (error.body.details) return { erros: errosPorCampo(error.body.details) };
  // Corpo recusado sem apontar o campo: a mensagem é técnica, não serve para a tela.
  if (error.body.code === CommonErrorCode.VALIDATION_ERROR) return { mensagem: ERRO_INESPERADO };
  return { mensagem: error.message };
}
