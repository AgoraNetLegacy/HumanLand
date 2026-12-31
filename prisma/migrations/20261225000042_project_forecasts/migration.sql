CREATE TABLE "LabProjectForecast" (
  "membershipId" TEXT NOT NULL REFERENCES "PasskeyLabMembership"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "planId" TEXT NOT NULL REFERENCES "LabProjectEdition"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "prediction" TEXT NOT NULL CHECK ("prediction" ~ '^-?(0|[1-9][0-9]{0,8})([.][0-9]{1,3})?$'),
  "rule" TEXT NOT NULL CHECK ("rule" IN ('EXACT','AT_LEAST','AT_MOST')),
  "confidence" INTEGER NOT NULL CHECK ("confidence" BETWEEN 0 AND 100),
  "rationale" TEXT NOT NULL CHECK (length(btrim("rationale")) BETWEEN 1 AND 600),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "dispute" TEXT CHECK (length(btrim("dispute")) BETWEEN 1 AND 600),
  "disputedAt" TIMESTAMP(3),
  CHECK (("dispute" IS NULL) = ("disputedAt" IS NULL)),
  PRIMARY KEY ("membershipId","planId")
);
CREATE INDEX "LabProjectForecast_planId_idx" ON "LabProjectForecast"("planId");
