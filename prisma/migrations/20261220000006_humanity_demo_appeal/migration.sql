CREATE TABLE "DemoHumanityAppeal" (
 "id" TEXT NOT NULL, "applicationId" TEXT NOT NULL, "reviewerId" TEXT, "decision" TEXT,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "decidedAt" TIMESTAMP(3),
 CONSTRAINT "DemoHumanityAppeal_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "DemoHumanityAppeal_applicationId_key" ON "DemoHumanityAppeal"("applicationId");
ALTER TABLE "DemoHumanityAppeal" ADD CONSTRAINT "DemoHumanityAppeal_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "DemoHumanityApplication"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DemoHumanityAppeal" ADD CONSTRAINT "DemoHumanityAppeal_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "Member"("id") ON DELETE SET NULL ON UPDATE CASCADE;
