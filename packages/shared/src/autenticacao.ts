import { z } from "zod";

/** Validade do token de sessão (e do cookie que o guarda): 7 dias. */
export const VALIDADE_TOKEN_SEGUNDOS = 7 * 24 * 60 * 60;

export const AutenticacaoErrorCode = {
  EMAIL_JA_CADASTRADO: "EMAIL_JA_CADASTRADO",
  CREDENCIAIS_INVALIDAS: "CREDENCIAIS_INVALIDAS",
} as const;

/** E-mail sempre sem espaços nas pontas e em minúsculas. */
export const emailSchema = z
  .string("Informe seu e-mail")
  .trim()
  .toLowerCase()
  .pipe(z.email("Informe um e-mail válido").max(254, "Informe um e-mail válido"));

export const cadastroSchema = z.object({
  nome: z
    .string("Informe seu nome")
    .trim()
    .min(1, "Informe seu nome")
    .max(100, "O nome pode ter no máximo 100 caracteres")
    // O PostgreSQL não guarda o caractere nulo em texto.
    .refine((nome) => !nome.includes("\0"), "O nome tem um caractere inválido"),
  email: emailSchema,
  senha: z
    .string("Informe uma senha")
    .min(8, "A senha precisa ter 8 caracteres ou mais")
    .max(128, "A senha pode ter no máximo 128 caracteres"),
});

export type Cadastro = z.infer<typeof cadastroSchema>;

/** No login, a regra de tamanho da senha não se aplica: senha errada é só senha errada. */
export const loginSchema = z.object({
  email: emailSchema,
  senha: z.string("Informe sua senha").min(1, "Informe sua senha"),
});

export type Login = z.infer<typeof loginSchema>;

export const tokenSessaoSchema = z.object({ token: z.string().min(1) });

export type TokenSessao = z.infer<typeof tokenSessaoSchema>;

/** Dados da pessoa logada que a tela usa. */
export const usuarioLogadoSchema = z.object({ nome: z.string() });

export type UsuarioLogado = z.infer<typeof usuarioLogadoSchema>;
