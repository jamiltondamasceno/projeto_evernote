import { APP_TIME_ZONE } from "@app/shared";

const FORMATO = new Intl.DateTimeFormat("pt-BR", {
  timeZone: APP_TIME_ZONE,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

/** Data ISO → "28/12/2026", no fuso da aplicação: igual no servidor e no navegador. */
export function formatarData(iso: string): string {
  return FORMATO.format(new Date(iso));
}
