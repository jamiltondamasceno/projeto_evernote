-- CreateTable
CREATE TABLE "Anotacao" (
    "id" UUID NOT NULL,
    "usuarioId" UUID NOT NULL,
    "titulo" TEXT NOT NULL,
    "descricao" TEXT NOT NULL DEFAULT '',
    "concluida" BOOLEAN NOT NULL DEFAULT false,
    "criadoEm" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMPTZ(3) NOT NULL,
    "deletadoEm" TIMESTAMPTZ(3),

    CONSTRAINT "Anotacao_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Anotacao_usuarioId_criadoEm_id_idx" ON "Anotacao"("usuarioId", "criadoEm" DESC, "id" DESC);

-- AddForeignKey
ALTER TABLE "Anotacao" ADD CONSTRAINT "Anotacao_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
