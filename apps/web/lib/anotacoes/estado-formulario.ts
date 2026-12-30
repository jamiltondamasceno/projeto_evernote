export type CampoAnotacao = "titulo" | "descricao" | "concluida" | "imagem";

/** Resultado devolvido ao formulário quando a anotação não é salva. */
export interface EstadoAnotacao {
  erros?: Partial<Record<CampoAnotacao, string>>;
  /** Erro que não é de um campo só. */
  mensagem?: string;
}

export const ERRO_AO_SALVAR = "Não foi possível salvar agora. Tente de novo em instantes.";
