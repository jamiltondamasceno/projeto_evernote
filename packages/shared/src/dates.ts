import { z } from "zod";

/** Fuso usado para decidir "hoje" e "mês atual". */
export const APP_TIME_ZONE = "America/Sao_Paulo";

/** Data de calendário sem hora, no formato YYYY-MM-DD. */
export const calendarDateSchema = z.iso.date();

export type CalendarDate = z.infer<typeof calendarDateSchema>;

/** Mês no formato YYYY-MM. */
export const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Use o formato AAAA-MM");

export type Month = z.infer<typeof monthSchema>;

const MAX_PERIOD_DAYS = 366;
const DAY_MS = 24 * 60 * 60 * 1000;

function toUtcMs(date: string): number {
  return Date.parse(`${date}T00:00:00Z`);
}

/** Período semiaberto [from, to). */
export const periodQuerySchema = z
  .object({ from: calendarDateSchema, to: calendarDateSchema })
  .refine((p) => toUtcMs(p.from) < toUtcMs(p.to), {
    message: "A data inicial deve ser anterior à final",
    path: ["to"],
  })
  .refine((p) => toUtcMs(p.to) - toUtcMs(p.from) <= MAX_PERIOD_DAYS * DAY_MS, {
    message: `O período pode ter no máximo ${MAX_PERIOD_DAYS} dias`,
    path: ["to"],
  });

export type PeriodQuery = z.infer<typeof periodQuerySchema>;

/** "2026-10" → { from: "2026-10-01", to: "2026-11-01" }. */
export function monthRange(month: Month): PeriodQuery {
  const [year, mon] = monthSchema.parse(month).split("-").map(Number) as [number, number];
  const next = mon === 12 ? { y: year + 1, m: 1 } : { y: year, m: mon + 1 };
  const pad = (n: number) => String(n).padStart(2, "0");
  return { from: `${year}-${pad(mon)}-01`, to: `${next.y}-${pad(next.m)}-01` };
}

/** Mês atual no fuso da aplicação, ex.: "2026-10". */
export function currentMonth(now: Date = new Date()): Month {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
  }).formatToParts(now);
  const year = parts.find((p) => p.type === "year")?.value;
  const month = parts.find((p) => p.type === "month")?.value;
  return `${year}-${month}`;
}
