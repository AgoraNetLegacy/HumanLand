-- CreateTable
CREATE TABLE "LabProjectEdition" (
    "id" TEXT NOT NULL,
    "workshopId" TEXT NOT NULL,
    "sourceVersion" INTEGER NOT NULL,
    "version" INTEGER NOT NULL,
    "kind" TEXT NOT NULL,
    "institution" TEXT NOT NULL,
    "authority" TEXT NOT NULL,
    "ruleChange" TEXT NOT NULL,
    "safeguards" TEXT NOT NULL,
    "evidence" TEXT NOT NULL,
    "experiment" TEXT NOT NULL,
    "metric" TEXT NOT NULL,
    "direction" TEXT NOT NULL,
    "target" TEXT NOT NULL,
    "reviewOn" TEXT NOT NULL,
    "observed" TEXT,
    "resultNote" TEXT,
    "changeNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "publishedAt" TIMESTAMP(3),

    CONSTRAINT "LabProjectEdition_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LabProjectConsent" (
    "editionId" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "decision" TEXT NOT NULL DEFAULT 'PENDING',

    CONSTRAINT "LabProjectConsent_pkey" PRIMARY KEY ("editionId","memberId")
);

-- CreateTable
CREATE TABLE "LabProjectVolunteer" (
    "workshopId" TEXT NOT NULL,
    "membershipId" TEXT NOT NULL,

    CONSTRAINT "LabProjectVolunteer_pkey" PRIMARY KEY ("workshopId","membershipId")
);

-- CreateIndex
CREATE INDEX "LabProjectEdition_publishedAt_idx" ON "LabProjectEdition"("publishedAt");

-- CreateIndex
CREATE UNIQUE INDEX "LabProjectEdition_workshopId_version_key" ON "LabProjectEdition"("workshopId", "version");

-- AddForeignKey
ALTER TABLE "LabProjectEdition" ADD CONSTRAINT "LabProjectEdition_workshopId_sourceVersion_fkey" FOREIGN KEY ("workshopId", "sourceVersion") REFERENCES "Finding"("workshopId", "version") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LabProjectConsent" ADD CONSTRAINT "LabProjectConsent_editionId_fkey" FOREIGN KEY ("editionId") REFERENCES "LabProjectEdition"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LabProjectVolunteer" ADD CONSTRAINT "LabProjectVolunteer_workshopId_fkey" FOREIGN KEY ("workshopId") REFERENCES "Workshop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LabProjectVolunteer" ADD CONSTRAINT "LabProjectVolunteer_membershipId_fkey" FOREIGN KEY ("membershipId") REFERENCES "PasskeyLabMembership"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- A published edition is never recycled as a draft.
CREATE UNIQUE INDEX "LabProjectEdition_pending" ON "LabProjectEdition"("workshopId") WHERE "publishedAt" IS NULL;
ALTER TABLE "LabProjectEdition" ADD CONSTRAINT "LabProjectEdition_shape" CHECK (
  "direction" IN ('MIN','MAX') AND
  ("observed" IS NULL) = ("resultNote" IS NULL) AND
  (("kind" = 'PLAN' AND "version" = 1 AND "observed" IS NULL) OR
   ("kind" = 'RESULT' AND "version" > 1 AND "observed" IS NOT NULL) OR
   ("kind" = 'CORRECTION' AND "version" > 1)) AND
  ("kind" = 'CORRECTION') = ("changeNote" IS NOT NULL)
);
ALTER TABLE "LabProjectConsent" ADD CONSTRAINT "LabProjectConsent_decision" CHECK ("decision" IN ('PENDING','APPROVE','DECLINE'));
