-- Existing self-issued and bounded fixtures keep their original behavior.
ALTER TABLE "LabAdmissionCohort"
  ADD COLUMN "witnessed" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "releasedAt" TIMESTAMP(3),
  ADD CONSTRAINT "LabAdmissionCohort_release" CHECK ("witnessed" OR "releasedAt" IS NULL);

CREATE TABLE "LabAttendanceWitness" (
  "cohortId" TEXT NOT NULL REFERENCES "LabAdmissionCohort"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "accountId" TEXT NOT NULL REFERENCES "PasskeyLabAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "seat" INTEGER NOT NULL CHECK ("seat" IN (1,2)),
  "observed" INTEGER CHECK ("observed" BETWEEN 0 AND 100),
  "submittedAt" TIMESTAMP(3),
  PRIMARY KEY ("cohortId","accountId"),
  CHECK (("observed" IS NULL) = ("submittedAt" IS NULL))
);
CREATE UNIQUE INDEX "LabAttendanceWitness_cohortId_seat_key" ON "LabAttendanceWitness"("cohortId","seat");
