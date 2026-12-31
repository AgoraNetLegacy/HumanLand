CREATE TABLE "LabCorrectionReview" (
  "membershipId" TEXT NOT NULL REFERENCES "PasskeyLabMembership"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "eventKey" TEXT NOT NULL,
  "correctionId" TEXT NOT NULL REFERENCES "Finding"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "projectId" TEXT REFERENCES "LabProjectEdition"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "decision" TEXT NOT NULL CHECK ("decision" IN ('REVISIT','STANDS','DISPUTED')),
  "reason" TEXT NOT NULL CHECK (length(btrim("reason")) BETWEEN 1 AND 500),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("membershipId","eventKey")
);
CREATE INDEX "LabCorrectionReview_correctionId_idx" ON "LabCorrectionReview"("correctionId");
CREATE INDEX "LabCorrectionReview_projectId_idx" ON "LabCorrectionReview"("projectId");
