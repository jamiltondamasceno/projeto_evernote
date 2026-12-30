import Link from "next/link";

import { ESTILO_BOTAO } from "@/components/estilo-botao";
import { cn } from "@/lib/utils";

type BotaoLinkProps = {
  href: string;
  children: React.ReactNode;
  className?: string;
};

export function BotaoLink({ href, children, className }: BotaoLinkProps) {
  return (
    <Link
      href={href}
      className={cn(ESTILO_BOTAO, className)}
    >
      {children}
    </Link>
  );
}
