CREATE TABLE "LabCircle" (
 "id" TEXT PRIMARY KEY,
 "name" TEXT NOT NULL,
 "nameKey" TEXT NOT NULL,
 "topic" TEXT NOT NULL,
 "purpose" TEXT NOT NULL,
 "starter" TEXT NOT NULL,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "ownerId" TEXT REFERENCES "PasskeyLabMembership"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "LabCircle_nameKey_key" ON "LabCircle"("nameKey");
CREATE INDEX "LabCircle_ownerId_idx" ON "LabCircle"("ownerId");
CREATE TABLE "LabCircleLink" (
 "id" TEXT PRIMARY KEY,
 "membershipId" TEXT NOT NULL REFERENCES "PasskeyLabMembership"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "circleId" TEXT NOT NULL REFERENCES "LabCircle"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "saved" BOOLEAN NOT NULL DEFAULT false,
 "joinedAt" TIMESTAMP(3),
 "question" TEXT,
 CHECK ("question" IS NULL OR "joinedAt" IS NOT NULL)
);
CREATE UNIQUE INDEX "LabCircleLink_membershipId_circleId_key" ON "LabCircleLink"("membershipId","circleId");
CREATE INDEX "LabCircleLink_circleId_joinedAt_idx" ON "LabCircleLink"("circleId","joinedAt");
