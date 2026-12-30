"use client";

import { type Anotacao, dadosAnotacaoSchema, TAMANHO_MAXIMO_TITULO } from "@app/shared";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { startTransition, useActionState, useEffect, useId, useLayoutEffect, useRef, useState } from "react";

import { CampoTexto } from "@/components/conta/CampoTexto";
import { ESTILO_BOTAO, ESTILO_BOTAO_SECUNDARIO } from "@/components/estilo-botao";
import { ESTILO_CAMPO } from "@/components/estilo-campo";
import { enderecoImagem } from "@/lib/anotacoes/endereco-imagem";
import { ERRO_AO_SALVAR, type EstadoAnotacao } from "@/lib/anotacoes/estado-formulario";
import { validarImagem } from "@/lib/anotacoes/validar-imagem";
import { errosPorCampo } from "@/lib/erros-por-campo";
import { cn } from "@/lib/utils";

import { CampoImagem } from "./CampoImagem";

type AnotacaoFormProps = {
  /** Salva e redireciona; só devolve algo quando não deu para salvar. */
  acao: (formData: FormData) => Promise<EstadoAnotacao>;
  /** Anotação em edição, que preenche os campos; sem ela, o formulário começa em branco. */
  anotacao?: Anotacao;
};

/**
 * Ao sair da tela, o Next só a oculta. A chave nova descarta o rascunho: a próxima visita
 * recomeça do que está salvo, ou em branco, inclusive se outra pessoa entrar neste navegador.
 */
export function AnotacaoForm(props: AnotacaoFormProps) {
  const [visita, setVisita] = useState(0);
  useLayoutEffect(() => () => setVisita((anterior) => anterior + 1), []);
  return <Campos key={visita} {...props} />;
}

type EstadoCampos = EstadoAnotacao & {
  /** Só usados quando o envio acontece antes de a página terminar de carregar. */
  valores?: { titulo: string; descricao: string; isConcluida: boolean };
};

function Campos({ acao, anotacao }: AnotacaoFormProps) {
  const [{ erros, mensagem, valores }, enviar, isEnviando] = useActionState(
    async (_anterior: EstadoCampos, formData: FormData): Promise<EstadoCampos> => ({
      ...(await salvar(acao, formData)),
      valores: {
        titulo: String(formData.get("titulo") ?? ""),
        descricao: String(formData.get("descricao") ?? ""),
        isConcluida: formData.has("concluida"),
      },
    }),
    {},
  );
  const formulario = useRef<HTMLFormElement>(null);
  const idDescricao = useId();
  const idConcluida = useId();

  // Leva o foco ao primeiro campo com erro.
  useEffect(() => {
    if (erros) formulario.current?.querySelector<HTMLElement>("[aria-invalid]")?.focus();
  }, [erros]);

  // Enviando por aqui, o React não limpa os campos no fim da ação, e a pessoa não perde nada
  // se der erro. `action` cobre o envio feito antes de a página terminar de carregar.
  const aoEnviar = (evento: React.SubmitEvent<HTMLFormElement>) => {
    evento.preventDefault();
    if (isEnviando) return;
    const formData = new FormData(evento.currentTarget);
    startTransition(() => enviar(formData));
  };

  return (
    <form ref={formulario} action={enviar} onSubmit={aoEnviar} noValidate className="mt-6 space-y-5">
      {mensagem && (
        <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2.5 text-sm">
          {mensagem}
        </p>
      )}
      <CampoTexto
        rotulo="Título"
        name="titulo"
        maxLength={TAMANHO_MAXIMO_TITULO}
        autoComplete="off"
        required
        defaultValue={valores?.titulo ?? anotacao?.titulo}
        erro={erros?.titulo}
      />
      <div>
        <label htmlFor={idDescricao} className="text-sm font-semibold">
          Descrição (opcional)
        </label>
        <textarea
          id={idDescricao}
          name="descricao"
          rows={8}
          defaultValue={valores?.descricao ?? anotacao?.descricao}
          aria-invalid={erros?.descricao ? true : undefined}
          aria-describedby={erros?.descricao ? `${idDescricao}-erro` : undefined}
          className={cn(ESTILO_CAMPO, "block resize-y")}
        />
        {erros?.descricao && (
          <p id={`${idDescricao}-erro`} className="mt-1.5 text-sm text-destructive">
            {erros.descricao}
          </p>
        )}
      </div>
      <CampoImagem erros={erros} imagemAtual={anotacao && enderecoImagem(anotacao)} />
      <div className="flex items-center gap-2.5">
        <input
          id={idConcluida}
          type="checkbox"
          name="concluida"
          value="true"
          defaultChecked={valores?.isConcluida ?? anotacao?.concluida}
          className="size-5 accent-foreground outline-offset-2 focus-visible:outline-2 focus-visible:outline-foreground"
        />
        <label htmlFor={idConcluida}>Marcar como concluída</label>
      </div>
      <div className="flex flex-wrap gap-3 pt-2">
        <button type="submit" disabled={isEnviando} className={cn(ESTILO_BOTAO, "disabled:opacity-60")}>
          {isEnviando ? "Salvando…" : "Salvar"}
        </button>
        <Link href={anotacao ? `/anotacoes/${anotacao.id}` : "/anotacoes"} className={ESTILO_BOTAO_SECUNDARIO}>
          Cancelar
        </Link>
      </div>
    </form>
  );
}

/** Confere tudo no navegador antes de enviar: nada grande demais chega a sair daqui. */
async function salvar(acao: AnotacaoFormProps["acao"], formData: FormData): Promise<EstadoAnotacao> {
  const dados = dadosAnotacaoSchema.safeParse(Object.fromEntries(formData));
  const erros: EstadoAnotacao["erros"] = dados.success ? {} : errosPorCampo(dados.error.issues);
  const imagem = formData.get("imagem");
  // Sem escolha, o formulário traz um arquivo vazio e sem nome.
  if (imagem instanceof File && imagem.name) {
    const erro = validarImagem(imagem);
    if (erro) erros.imagem = erro;
  } else {
    formData.delete("imagem");
  }
  if (Object.keys(erros).length > 0) return { erros };

  try {
    return await acao(formData);
  } catch (error) {
    unstable_rethrow(error); // salvou: o Next leva à tela seguinte
    return { mensagem: ERRO_AO_SALVAR };
  }
}
