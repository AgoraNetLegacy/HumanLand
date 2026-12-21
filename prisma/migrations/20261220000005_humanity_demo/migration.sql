CREATE TABLE "DemoHumanityApplication" (
 "id" TEXT NOT NULL, "applicantId" TEXT NOT NULL, "status" TEXT NOT NULL DEFAULT 'PENDING', "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "DemoHumanityApplication_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "DemoHumanityApplication_applicantId_key" ON "DemoHumanityApplication"("applicantId");
CREATE TABLE "DemoHumanityReview" (
 "id" TEXT NOT NULL, "applicationId" TEXT NOT NULL, "reviewerId" TEXT NOT NULL, "decision" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "DemoHumanityReview_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "DemoHumanityReview_applicationId_reviewerId_key" ON "DemoHumanityReview"("applicationId", "reviewerId");
ALTER TABLE "DemoHumanityApplication" ADD CONSTRAINT "DemoHumanityApplication_applicantId_fkey" FOREIGN KEY ("applicantId") REFERENCES "Member"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DemoHumanityReview" ADD CONSTRAINT "DemoHumanityReview_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "DemoHumanityApplication"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DemoHumanityReview" ADD CONSTRAINT "DemoHumanityReview_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "Member"("id") ON DELETE CASCADE ON UPDATE CASCADE;
