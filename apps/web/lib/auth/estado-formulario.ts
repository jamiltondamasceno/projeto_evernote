export type CampoConta = "nome" | "email" | "senha";

/** Resultado devolvido pelas ações de cadastro e login ao formulário. */
export interface EstadoFormulario {
  erros?: Partial<Record<CampoConta, string>>;
  /** Erro que não é de um campo só, como "E-mail ou senha inválidos". */
  mensagem?: string;
  valores?: { nome?: string; email?: string };
}
