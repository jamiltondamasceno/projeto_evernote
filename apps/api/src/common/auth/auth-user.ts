/** Usuário autenticado anexado à requisição pelo AccessGuard. Só o id. */
export interface AuthUser {
  id: string;
}

declare module "express" {
  interface Request {
    user?: AuthUser;
  }
}
