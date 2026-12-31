CREATE TABLE "LabModerationCase" (
 "id" TEXT NOT NULL,
 "workshopId" TEXT NOT NULL,
 "contributionId" TEXT NOT NULL,
 "reporterId" TEXT NOT NULL,
 "authorId" TEXT NOT NULL,
 "rule" TEXT NOT NULL,
 "status" TEXT NOT NULL DEFAULT 'OPEN',
 "disposition" TEXT,
 "reviewerId" TEXT,
 "resolvedAt" TIMESTAMP(3),
 "appealById" TEXT,
 "appealStatus" TEXT,
 "appealReviewerId" TEXT,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "LabModerationCase_pkey" PRIMARY KEY ("id"),
 CONSTRAINT "LabModerationCase_workshopId_fkey" FOREIGN KEY ("workshopId") REFERENCES "Workshop"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 CONSTRAINT "LabModerationCase_contributionId_fkey" FOREIGN KEY ("contributionId") REFERENCES "Contribution"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "LabModerationCase_contributionId_reporterId_key" ON "LabModerationCase"("contributionId","reporterId");
CREATE INDEX "LabModerationCase_workshopId_status_idx" ON "LabModerationCase"("workshopId","status");
