-- CreateTable
CREATE TABLE "LabTopicWatch" (
    "membershipId" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "since" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "muted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "LabTopicWatch_pkey" PRIMARY KEY ("membershipId","topic")
);

-- CreateTable
CREATE TABLE "LabFindingLink" (
    "membershipId" TEXT NOT NULL,
    "workshopId" TEXT NOT NULL,
    "savedAt" TIMESTAMP(3),
    "afterVersion" INTEGER,
    "muted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "LabFindingLink_pkey" PRIMARY KEY ("membershipId","workshopId")
);

-- CreateTable
CREATE TABLE "LabInboxMark" (
    "membershipId" TEXT NOT NULL,
    "eventKey" TEXT NOT NULL,
    "cleared" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "LabInboxMark_pkey" PRIMARY KEY ("membershipId","eventKey")
);

-- AddForeignKey
ALTER TABLE "LabTopicWatch" ADD CONSTRAINT "LabTopicWatch_membershipId_fkey" FOREIGN KEY ("membershipId") REFERENCES "PasskeyLabMembership"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LabFindingLink" ADD CONSTRAINT "LabFindingLink_membershipId_fkey" FOREIGN KEY ("membershipId") REFERENCES "PasskeyLabMembership"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LabFindingLink" ADD CONSTRAINT "LabFindingLink_workshopId_fkey" FOREIGN KEY ("workshopId") REFERENCES "Workshop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LabInboxMark" ADD CONSTRAINT "LabInboxMark_membershipId_fkey" FOREIGN KEY ("membershipId") REFERENCES "PasskeyLabMembership"("id") ON DELETE CASCADE ON UPDATE CASCADE;


ALTER TABLE "LabFindingLink" ADD CONSTRAINT "finding_preference"
  CHECK (("savedAt" IS NOT NULL OR "afterVersion" IS NOT NULL)
    AND ("afterVersion" IS NULL OR "afterVersion">0)
    AND (NOT "muted" OR "afterVersion" IS NOT NULL));
