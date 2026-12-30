import { APP_TIME_ZONE } from "@app/shared";

const FORMATO = new Intl.DateTimeFormat("pt-BR", {
  timeZone: APP_TIME_ZONE,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const FORMATO_HORA = new Intl.DateTimeFormat("pt-BR", { timeZone: APP_TIME_ZONE, hour: "2-digit", minute: "2-digit" });

/** Data ISO → "28/12/2026", no fuso da aplicação: igual no servidor e no navegador. */
export function formatarData(iso: string): string {
  return FORMATO.format(new Date(iso));
}

/** Data ISO → "28/12/2026 às 14:30", no fuso da aplicação. */
export function formatarDataHora(iso: string): string {
  return `${formatarData(iso)} às ${FORMATO_HORA.format(new Date(iso))}`;
}
