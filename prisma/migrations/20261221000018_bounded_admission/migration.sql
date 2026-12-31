CREATE TABLE "LabAdmissionCohort" (
    "id" TEXT NOT NULL,
    "capacity" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closedAt" TIMESTAMP(3),
    CONSTRAINT "LabAdmissionCohort_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "LabAdmissionCohort_singleton" CHECK ("id" = 'bounded-fictional' AND "capacity" BETWEEN 1 AND 100)
);
ALTER TABLE "PasskeyLabInvite" ALTER COLUMN "issuedById" DROP NOT NULL,
    ADD COLUMN "cohortId" TEXT,
    ADD COLUMN "slot" INTEGER;
ALTER TABLE "PasskeyLabInvite" ADD CONSTRAINT "PasskeyLabInvite_cohortId_fkey" FOREIGN KEY ("cohortId") REFERENCES "LabAdmissionCohort"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE UNIQUE INDEX "PasskeyLabInvite_cohortId_slot_key" ON "PasskeyLabInvite"("cohortId", "slot");
ALTER TABLE "PasskeyLabInvite" ADD CONSTRAINT "PasskeyLabInvite_issuer_kind" CHECK (
    ("issuedById" IS NOT NULL AND "cohortId" IS NULL AND "slot" IS NULL)
    OR ("issuedById" IS NULL AND "cohortId" IS NOT NULL AND "slot" IS NOT NULL AND "slot" BETWEEN 1 AND 100)
);
