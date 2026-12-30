/** Cookie que leva o resultado de uma ação à tela seguinte. Guarda só o código, nunca o texto. */
export const COOKIE_AVISO = "aviso";

export const TEXTO_AVISO = {
  "anotacao-criada": "Anotação criada",
  "anotacao-salva": "Alterações salvas",
  "anotacao-excluida": "Anotação excluída",
} as const;

export type CodigoAviso = keyof typeof TEXTO_AVISO;

/** Texto do aviso guardado em `document.cookie`. Código desconhecido não mostra nada. */
export function lerAviso(cookies: string): string | null {
  const codigo = new RegExp(`(?:^|; )${COOKIE_AVISO}=([^;]*)`).exec(cookies)?.[1] ?? "";
  return Object.hasOwn(TEXTO_AVISO, codigo) ? TEXTO_AVISO[codigo as CodigoAviso] : null;
}
