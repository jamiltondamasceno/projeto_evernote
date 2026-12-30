import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "__PROJECT_TITLE__",
  description: "__PROJECT_SUMMARY__",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
