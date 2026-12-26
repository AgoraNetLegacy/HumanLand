CREATE TABLE "LabPoll" (
  "id" TEXT NOT NULL,
  "workshopId" TEXT NOT NULL,
  "question" TEXT NOT NULL,
  "options" JSONB NOT NULL,
  "closesAt" TIMESTAMP(3) NOT NULL,
  "closedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "LabPoll_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "LabPoll_workshopId_fkey" FOREIGN KEY ("workshopId") REFERENCES "Workshop"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "LabPoll_workshopId_idx" ON "LabPoll"("workshopId");
CREATE TABLE "LabPollVoter" (
  "pollId" TEXT NOT NULL,
  "memberId" TEXT NOT NULL,
  "choice" INTEGER,
  "requestId" TEXT,
  "votedAt" TIMESTAMP(3),
  CONSTRAINT "LabPollVoter_pkey" PRIMARY KEY ("pollId", "memberId"),
  CONSTRAINT "LabPollVoter_pollId_fkey" FOREIGN KEY ("pollId") REFERENCES "LabPoll"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "LabPollVoter_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "Member"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
