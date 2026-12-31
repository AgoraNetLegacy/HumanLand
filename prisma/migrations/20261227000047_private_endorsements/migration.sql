-- CreateTable
CREATE TABLE "LabEndorsement" (
    "id" TEXT NOT NULL,
    "workshopId" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "contributionId" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "correctionCount" INTEGER NOT NULL,

    CONSTRAINT "LabEndorsement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "LabEndorsement_contributionId_idx" ON "LabEndorsement"("contributionId");

-- CreateIndex
CREATE UNIQUE INDEX "LabEndorsement_workshopId_memberId_contributionId_key" ON "LabEndorsement"("workshopId", "memberId", "contributionId");

-- AddForeignKey
ALTER TABLE "LabEndorsement" ADD CONSTRAINT "LabEndorsement_workshopId_memberId_fkey" FOREIGN KEY ("workshopId", "memberId") REFERENCES "WorkshopMember"("workshopId", "memberId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LabEndorsement" ADD CONSTRAINT "LabEndorsement_contributionId_fkey" FOREIGN KEY ("contributionId") REFERENCES "Contribution"("id") ON DELETE CASCADE ON UPDATE CASCADE;
