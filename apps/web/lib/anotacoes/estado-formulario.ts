export type CampoAnotacao = "titulo" | "descricao" | "concluida" | "imagem";

/** Resultado devolvido ao formulário quando a anotação não é salva. */
export interface EstadoAnotacao {
  erros?: Partial<Record<CampoAnotacao, string>>;
  /** Erro que não é de um campo só. */
  mensagem?: string;
}

export const ERRO_AO_SALVAR = "Não foi possível salvar agora. Tente de novo em instantes.";

/** Resultado das ações sem formulário, como concluir. Sem `erro`, deu certo. */
export interface ResultadoAcao {
  erro?: string;
}

export const ERRO_AO_CONCLUIR = "Não foi possível mudar a situação da anotação. Tente de novo em instantes.";
export const ERRO_AO_EXCLUIR = "Não foi possível excluir agora. Tente de novo em instantes.";
export const ERRO_NAO_ENCONTRADA = "Esta anotação não foi encontrada. Ela pode ter sido excluída.";
