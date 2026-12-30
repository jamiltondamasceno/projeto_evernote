// Tira segredos e dados pessoais de um texto antes de ele ir para o log.
// É uma rede de proteção: o certo continua sendo não logar esses valores.
const RULES: [RegExp, string][] = [
  [/\b([a-z][a-z0-9+.-]*:\/\/)[^\s:@/]+:[^\s@/]+@/gi, "$1***@"],
  [/\bBearer\s+[\w.~+/=-]+/g, "Bearer ***"],
  [/\beyJ[\w-]+\.[\w-]+\.[\w-]+/g, "***"],
  [/\b(password|passwordHash|senha|senhaHash|secret|token|refreshToken|accessToken)(["']?\s*[:=]\s*)("[^"]*"|'[^']*'|[^\s,;}]+)/gi, "$1$2***"],
  [/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "***@***"],
];

// Limite do texto analisado: os padrões acima varrem o texto inteiro e um log
// enorme e controlado por quem ataca (ex.: mensagem de erro com a entrada) os
// deixaria lentos (CWE-1333). Passou do limite, o resto é cortado.
const MAX_CHARS = 8_000;

export function redact(input: string): string {
  const text = input.length > MAX_CHARS ? `${input.slice(0, MAX_CHARS)}…[cortado]` : input;
  return RULES.reduce((result, [pattern, replacement]) => result.replace(pattern, replacement), text);
}
