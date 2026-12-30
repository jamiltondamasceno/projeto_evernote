import { SetMetadata } from "@nestjs/common";

export const IS_PUBLIC_KEY = "isPublic";

/** Libera a rota do guard global. Use só onde a spec diz que é público. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
