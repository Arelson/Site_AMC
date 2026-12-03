-- CreateEnum
CREATE TYPE "TipoDiretoria" AS ENUM ('DIRETORIA_EXECUTIVA', 'DIRETORIA_TECNICA', 'CONSELHO_FISCAL', 'RELACOES_INSTITUCIONAIS');

-- CreateTable
CREATE TABLE "SobreAcademia" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "ataOrigem" TEXT NOT NULL,
    "missao" TEXT NOT NULL,
    "visao" TEXT NOT NULL,
    "gestaoAtual" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SobreAcademia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MembroDiretoria" (
    "id" SERIAL NOT NULL,
    "diretoria" "TipoDiretoria" NOT NULL,
    "cargo" TEXT NOT NULL,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "memberId" INTEGER NOT NULL,

    CONSTRAINT "MembroDiretoria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentoSobre" (
    "id" SERIAL NOT NULL,
    "tituloExibicao" TEXT,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "documentId" INTEGER NOT NULL,

    CONSTRAINT "DocumentoSobre_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MembroDiretoria_diretoria_memberId_key" ON "MembroDiretoria"("diretoria", "memberId");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentoSobre_documentId_key" ON "DocumentoSobre"("documentId");

-- AddForeignKey
ALTER TABLE "MembroDiretoria" ADD CONSTRAINT "MembroDiretoria_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "Member"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentoSobre" ADD CONSTRAINT "DocumentoSobre_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "PublicDocument"("id") ON DELETE CASCADE ON UPDATE CASCADE;
