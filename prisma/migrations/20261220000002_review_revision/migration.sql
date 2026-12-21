CREATE TABLE "ReviewRevision" ("id" TEXT NOT NULL, "reviewId" TEXT NOT NULL, "summary" TEXT NOT NULL, "dissent" TEXT NOT NULL, "changedBy" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "ReviewRevision_pkey" PRIMARY KEY ("id"));
CREATE INDEX "ReviewRevision_reviewId_idx" ON "ReviewRevision"("reviewId");
ALTER TABLE "ReviewRevision" ADD CONSTRAINT "ReviewRevision_reviewId_fkey" FOREIGN KEY ("reviewId") REFERENCES "PhaseReview"("id") ON DELETE CASCADE ON UPDATE CASCADE;
