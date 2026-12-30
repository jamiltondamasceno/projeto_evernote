// Área logada. O recurso de conta e acesso acrescenta aqui a verificação de
// sessão (verifySession) antes de renderizar qualquer página deste grupo.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-full flex-col">{children}</div>;
}
