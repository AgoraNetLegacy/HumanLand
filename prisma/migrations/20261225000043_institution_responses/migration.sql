CREATE TABLE "LabInstitutionResponse" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "editionId" TEXT NOT NULL REFERENCES "LabProjectEdition"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "decision" TEXT NOT NULL CHECK ("decision" IN ('RETAIN','REVISE','REPEAT','STOP')),
  "reason" TEXT NOT NULL CHECK (length(btrim("reason")) BETWEEN 1 AND 600),
  "owner" TEXT NOT NULL CHECK (length(btrim("owner")) BETWEEN 1 AND 120),
  "nextReview" TEXT NOT NULL CHECK ("nextReview" ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
  "phase" TEXT,
  "publishedAt" TIMESTAMP(3),
  "reopenedAt" TIMESTAMP(3),
  CHECK ("reopenedAt" IS NULL OR ("publishedAt" IS NOT NULL AND "phase" IS NOT NULL))
);
CREATE UNIQUE INDEX "LabInstitutionResponse_editionId_key" ON "LabInstitutionResponse"("editionId");
CREATE TABLE "LabResponseConsent" (
  "responseId" TEXT NOT NULL REFERENCES "LabInstitutionResponse"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "memberId" TEXT NOT NULL,
  "decision" TEXT NOT NULL DEFAULT 'PENDING' CHECK ("decision" IN ('PENDING','APPROVE','DECLINE')),
  PRIMARY KEY ("responseId","memberId")
);
