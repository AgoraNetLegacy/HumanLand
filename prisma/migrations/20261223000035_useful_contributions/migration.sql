-- CreateTable
CREATE TABLE "LabAcknowledgement" (
    "contributionId" TEXT NOT NULL,
    "membershipId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "correctionCount" INTEGER NOT NULL,

    CONSTRAINT "LabAcknowledgement_pkey" PRIMARY KEY ("contributionId","membershipId","kind")
);

-- AddForeignKey
ALTER TABLE "LabAcknowledgement" ADD CONSTRAINT "LabAcknowledgement_contributionId_fkey" FOREIGN KEY ("contributionId") REFERENCES "Contribution"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LabAcknowledgement" ADD CONSTRAINT "LabAcknowledgement_membershipId_fkey" FOREIGN KEY ("membershipId") REFERENCES "PasskeyLabMembership"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "LabAcknowledgement" ADD CONSTRAINT "valid_acknowledgement"
  CHECK ("kind" IN ('source','objection') AND "correctionCount" >= 0);
