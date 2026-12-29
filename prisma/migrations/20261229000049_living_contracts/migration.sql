-- CreateTable
CREATE TABLE "LabContractRevision" (
    "id" TEXT NOT NULL,
    "workshopId" TEXT NOT NULL,
    "sourceVersion" INTEGER NOT NULL,
    "revision" INTEGER NOT NULL,
    "topic" TEXT NOT NULL,
    "terms" JSONB NOT NULL,
    "roster" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "withdrawnAt" TIMESTAMP(3),
    "edition" INTEGER,
    "publishedAt" TIMESTAMP(3),

    CONSTRAINT "LabContractRevision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LabContractReview" (
    "revisionId" TEXT NOT NULL,
    "sequence" INTEGER NOT NULL,
    "memberId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "field" TEXT,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LabContractReview_pkey" PRIMARY KEY ("revisionId","sequence")
);

-- CreateIndex
CREATE INDEX "LabContractRevision_publishedAt_idx" ON "LabContractRevision"("publishedAt");

-- CreateIndex
CREATE UNIQUE INDEX "LabContractRevision_workshopId_revision_key" ON "LabContractRevision"("workshopId", "revision");

-- CreateIndex
CREATE UNIQUE INDEX "LabContractRevision_workshopId_edition_key" ON "LabContractRevision"("workshopId", "edition");

-- AddForeignKey
ALTER TABLE "LabContractRevision" ADD CONSTRAINT "LabContractRevision_workshopId_sourceVersion_fkey" FOREIGN KEY ("workshopId", "sourceVersion") REFERENCES "Finding"("workshopId", "version") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LabContractReview" ADD CONSTRAINT "LabContractReview_revisionId_fkey" FOREIGN KEY ("revisionId") REFERENCES "LabContractRevision"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "LabContractRevision" ADD CONSTRAINT "contract_state" CHECK (
  "revision" > 0 AND "roster" IS NOT NULL AND cardinality("roster") >= 2 AND
  (("publishedAt" IS NULL AND "edition" IS NULL) OR
   ("publishedAt" IS NOT NULL AND "edition" IS NOT NULL AND "edition" > 0 AND "withdrawnAt" IS NULL))
);
ALTER TABLE "LabContractReview" ADD CONSTRAINT "contract_review" CHECK (
  "sequence" > 0 AND (("action" = 'contract-request' AND "field" IS NOT NULL AND "reason" IS NOT NULL) OR
  ("action" IN ('contract-consent','contract-retract') AND "field" IS NULL AND "reason" IS NULL))
);
