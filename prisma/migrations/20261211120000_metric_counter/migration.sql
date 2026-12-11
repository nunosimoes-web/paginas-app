-- Contador diário agregado, sem identificadores (cliques em «Assinar»).
-- Migração aditiva: só cria uma tabela nova; não altera nem apaga dados.
-- Rollback: DROP TABLE "MetricCounter";
CREATE TABLE "MetricCounter" (
    "key" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "MetricCounter_pkey" PRIMARY KEY ("key","day")
);
