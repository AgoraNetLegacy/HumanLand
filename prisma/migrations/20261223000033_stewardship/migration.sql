-- AlterTable
ALTER TABLE "LabCircle" ADD COLUMN     "archivedAt" TIMESTAMP(3),
ADD COLUMN     "revision" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "rules" TEXT NOT NULL DEFAULT 'Challenge ideas respectfully. Explain your reasoning and use fictional examples only.';

-- AlterTable
ALTER TABLE "LabCircleLink" ADD COLUMN     "following" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "postedAt" TIMESTAMP(3),
ADD COLUMN     "questionKey" TEXT;

-- CreateTable
CREATE TABLE "LabWorkshopInvitation" (
    "id" TEXT NOT NULL,
    "workshopId" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "recipientId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "closedAt" TIMESTAMP(3),

    CONSTRAINT "LabWorkshopInvitation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LabCircleRevision" (
    "circleId" TEXT NOT NULL,
    "revision" INTEGER NOT NULL,
    "purpose" TEXT NOT NULL,
    "rules" TEXT NOT NULL,
    "replacedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LabCircleRevision_pkey" PRIMARY KEY ("circleId","revision")
);

-- CreateTable
CREATE TABLE "LabCircleMute" (
    "membershipId" TEXT NOT NULL,
    "circleId" TEXT NOT NULL,

    CONSTRAINT "LabCircleMute_pkey" PRIMARY KEY ("membershipId","circleId")
);

-- CreateTable
CREATE TABLE "LabMemberBlock" (
    "blockerId" TEXT NOT NULL,
    "blockedId" TEXT NOT NULL,

    CONSTRAINT "LabMemberBlock_pkey" PRIMARY KEY ("blockerId","blockedId")
);

-- CreateTable
CREATE TABLE "LabCircleReview" (
    "id" TEXT NOT NULL,
    "linkId" TEXT NOT NULL,
    "reporterId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "reviewerId" TEXT,
    "decision" TEXT,
    "reason" TEXT,
    "appeal" TEXT,
    "appealReviewerId" TEXT,
    "outcome" TEXT,
    "explanation" TEXT,

    CONSTRAINT "LabCircleReview_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "LabWorkshopInvitation_recipientId_closedAt_expiresAt_idx" ON "LabWorkshopInvitation"("recipientId", "closedAt", "expiresAt");

-- CreateIndex
CREATE INDEX "LabWorkshopInvitation_senderId_createdAt_idx" ON "LabWorkshopInvitation"("senderId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "LabWorkshopInvitation_workshopId_recipientId_key" ON "LabWorkshopInvitation"("workshopId", "recipientId");

-- CreateIndex
CREATE INDEX "LabMemberBlock_blockedId_idx" ON "LabMemberBlock"("blockedId");

-- CreateIndex
CREATE UNIQUE INDEX "LabCircleReview_linkId_key" ON "LabCircleReview"("linkId");

-- CreateIndex
CREATE UNIQUE INDEX "LabCircleLink_questionKey_key" ON "LabCircleLink"("questionKey");

-- AddForeignKey
ALTER TABLE "LabWorkshopInvitation" ADD CONSTRAINT "LabWorkshopInvitation_workshopId_fkey" FOREIGN KEY ("workshopId") REFERENCES "PasskeyLabWorkshop"("workshopId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LabWorkshopInvitation" ADD CONSTRAINT "LabWorkshopInvitation_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "PasskeyLabMembership"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LabWorkshopInvitation" ADD CONSTRAINT "LabWorkshopInvitation_recipientId_fkey" FOREIGN KEY ("recipientId") REFERENCES "PasskeyLabMembership"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LabCircleRevision" ADD CONSTRAINT "LabCircleRevision_circleId_fkey" FOREIGN KEY ("circleId") REFERENCES "LabCircle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LabCircleMute" ADD CONSTRAINT "LabCircleMute_membershipId_fkey" FOREIGN KEY ("membershipId") REFERENCES "PasskeyLabMembership"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LabCircleMute" ADD CONSTRAINT "LabCircleMute_circleId_fkey" FOREIGN KEY ("circleId") REFERENCES "LabCircle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LabMemberBlock" ADD CONSTRAINT "LabMemberBlock_blockerId_fkey" FOREIGN KEY ("blockerId") REFERENCES "PasskeyLabMembership"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LabMemberBlock" ADD CONSTRAINT "LabMemberBlock_blockedId_fkey" FOREIGN KEY ("blockedId") REFERENCES "PasskeyLabMembership"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LabCircleReview" ADD CONSTRAINT "LabCircleReview_linkId_fkey" FOREIGN KEY ("linkId") REFERENCES "LabCircleLink"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Preserve existing board links. New edits rotate the visible question reference.
UPDATE "LabCircleLink" SET "questionKey"="id", "postedAt"="joinedAt" WHERE "question" IS NOT NULL;
ALTER TABLE "LabCircleLink" ADD CONSTRAINT "follow_joined" CHECK (NOT "following" OR "joinedAt" IS NOT NULL);
ALTER TABLE "LabMemberBlock" ADD CONSTRAINT "distinct_members" CHECK ("blockedId"<>"blockerId");
ALTER TABLE "LabWorkshopInvitation" ADD CONSTRAINT "distinct_accounts" CHECK ("senderId"<>"recipientId");
ALTER TABLE "LabCircleReview" ADD CONSTRAINT "separate_reviewers" CHECK (
  "reporterId" <> "reviewerId" AND "appealReviewerId" <> "reviewerId" AND "appealReviewerId" <> "reporterId"
);

-- No existing creator is newly identified by this migration.
ALTER TABLE "LabCircle" ADD COLUMN "namedSteward" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "LabCircleLink" ADD COLUMN "reviewRole" TEXT NOT NULL DEFAULT 'MEMBER',
  ADD CONSTRAINT "review_role" CHECK ("reviewRole"='MEMBER' OR ("joinedAt" IS NOT NULL AND "reviewRole" IN ('VOLUNTEER','MODERATOR')));
