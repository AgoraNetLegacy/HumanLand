ALTER TABLE "PasskeyLabMembership" ADD COLUMN "memberId" TEXT;
CREATE UNIQUE INDEX "PasskeyLabMembership_memberId_key" ON "PasskeyLabMembership"("memberId");
ALTER TABLE "PasskeyLabMembership" ADD CONSTRAINT "PasskeyLabMembership_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "Member"("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE TABLE "PasskeyLabWorkshop" ("workshopId" TEXT NOT NULL, CONSTRAINT "PasskeyLabWorkshop_pkey" PRIMARY KEY ("workshopId"));
ALTER TABLE "PasskeyLabWorkshop" ADD CONSTRAINT "PasskeyLabWorkshop_workshopId_fkey" FOREIGN KEY ("workshopId") REFERENCES "Workshop"("id") ON DELETE CASCADE ON UPDATE CASCADE;
