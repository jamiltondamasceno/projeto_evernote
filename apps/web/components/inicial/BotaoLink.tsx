import Link from "next/link";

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
      className={cn(
        "inline-flex items-center justify-center rounded-md bg-foreground px-5 py-2.5 text-sm font-semibold text-background transition-colors hover:bg-brand focus-visible:bg-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground",
        className,
      )}
    >
      {children}
    </Link>
  );
}
