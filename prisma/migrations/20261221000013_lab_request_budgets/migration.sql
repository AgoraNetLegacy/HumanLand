-- Local lab traffic budgets; identifiers are an internal account key or a shared bucket.
CREATE TABLE "LabRequestBudget" (
  "id" TEXT NOT NULL,
  "count" INTEGER NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "LabRequestBudget_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "LabRequestBudget_expiresAt_idx" ON "LabRequestBudget"("expiresAt");
