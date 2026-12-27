-- CreateTable
CREATE TABLE "LabEvidenceProposal" (
    "id" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "reviewerId" TEXT,
    "topic" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "target" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "publisher" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "area" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "limitation" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sentAt" TIMESTAMP(3),
    "closedAt" TIMESTAMP(3),

    CONSTRAINT "LabEvidenceProposal_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "LabEvidenceProposal_authorId_createdAt_idx" ON "LabEvidenceProposal"("authorId", "createdAt");

-- CreateIndex
CREATE INDEX "LabEvidenceProposal_reviewerId_status_idx" ON "LabEvidenceProposal"("reviewerId", "status");

-- AddForeignKey
ALTER TABLE "LabEvidenceProposal" ADD CONSTRAINT "LabEvidenceProposal_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "PasskeyLabMembership"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LabEvidenceProposal" ADD CONSTRAINT "LabEvidenceProposal_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "PasskeyLabMembership"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "LabEvidenceProposal"
    ADD CONSTRAINT "independent_reviewer" CHECK ("authorId" <> "reviewerId"),
    ADD CONSTRAINT "proposal_lifecycle" CHECK (
      ("status"='draft' AND "reviewerId" IS NULL AND "sentAt" IS NULL AND "closedAt" IS NULL AND "reason" IS NULL)
      OR ("status"='pending' AND "reviewerId" IS NOT NULL AND "sentAt" IS NOT NULL AND "closedAt" IS NULL AND "reason" IS NULL)
      OR ("status"='withdrawn' AND "closedAt" IS NOT NULL AND "reason" IS NULL)
      OR ("status" IN ('recommend','changes','decline') AND "reviewerId" IS NOT NULL AND "sentAt" IS NOT NULL AND "closedAt" IS NOT NULL AND "reason" IS NOT NULL)
    );
