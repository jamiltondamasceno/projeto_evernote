// Área logada. A sessão é verificada em cada página, com exigirUsuario() dentro
// de <Suspense>: o layout não roda de novo a cada navegação e não protegeria nada.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-1 flex-col">{children}</div>;
}
