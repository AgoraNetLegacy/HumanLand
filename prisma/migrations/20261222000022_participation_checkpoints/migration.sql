ALTER TABLE "PasskeyLabWorkshop" ADD COLUMN "checkpointProvider" TEXT NOT NULL DEFAULT 'OFF',
 ADD COLUMN "checkpointSeed" TEXT;
ALTER TABLE "LabPoll" ADD COLUMN "checkpointProvider" TEXT NOT NULL DEFAULT 'OFF';
CREATE TABLE "LabParticipationCheckpoint" (
 "workshopId" TEXT NOT NULL,
 "memberId" TEXT NOT NULL,
 "kind" TEXT NOT NULL,
 "scopeId" TEXT NOT NULL,
 "provider" TEXT NOT NULL,
 "nonce" TEXT NOT NULL,
 "puzzleA" INTEGER,
 "puzzleB" INTEGER,
 "expiresAt" TIMESTAMP(3) NOT NULL,
 "verifiedUntil" TIMESTAMP(3),
 CONSTRAINT "LabParticipationCheckpoint_pkey" PRIMARY KEY ("workshopId","memberId","kind","scopeId"),
 CONSTRAINT "LabParticipationCheckpoint_workshopId_memberId_fkey" FOREIGN KEY ("workshopId","memberId") REFERENCES "WorkshopMember"("workshopId","memberId") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "LabParticipationCheckpoint_nonce_key" ON "LabParticipationCheckpoint"("nonce");
