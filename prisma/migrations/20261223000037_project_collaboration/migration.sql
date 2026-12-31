-- AlterTable
ALTER TABLE "LabProjectVolunteer" ADD COLUMN     "introKey" TEXT,
ADD COLUMN     "introVersion" INTEGER;

-- CreateTable
CREATE TABLE "LabProjectExchange" (
    "id" TEXT NOT NULL,
    "workshopId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "firstId" TEXT NOT NULL,
    "secondId" TEXT NOT NULL,
    "firstSent" BOOLEAN NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LabProjectExchange_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LabProjectNote" (
    "exchangeId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "fromFirst" BOOLEAN NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LabProjectNote_pkey" PRIMARY KEY ("exchangeId","position")
);

-- CreateTable
CREATE TABLE "LabProjectReport" (
    "id" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "excerpt" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LabProjectReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "LabProjectExchange_firstId_createdAt_idx" ON "LabProjectExchange"("firstId", "createdAt");

-- CreateIndex
CREATE INDEX "LabProjectExchange_secondId_createdAt_idx" ON "LabProjectExchange"("secondId", "createdAt");

-- CreateIndex
CREATE INDEX "LabProjectExchange_expiresAt_idx" ON "LabProjectExchange"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "LabProjectExchange_workshopId_firstId_secondId_key" ON "LabProjectExchange"("workshopId", "firstId", "secondId");

-- CreateIndex
CREATE INDEX "LabProjectReport_expiresAt_idx" ON "LabProjectReport"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "LabProjectVolunteer_introKey_key" ON "LabProjectVolunteer"("introKey");

-- AddForeignKey
ALTER TABLE "LabProjectExchange" ADD CONSTRAINT "LabProjectExchange_workshopId_version_fkey" FOREIGN KEY ("workshopId", "version") REFERENCES "LabProjectEdition"("workshopId", "version") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LabProjectExchange" ADD CONSTRAINT "LabProjectExchange_firstId_fkey" FOREIGN KEY ("firstId") REFERENCES "PasskeyLabMembership"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LabProjectExchange" ADD CONSTRAINT "LabProjectExchange_secondId_fkey" FOREIGN KEY ("secondId") REFERENCES "PasskeyLabMembership"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LabProjectNote" ADD CONSTRAINT "LabProjectNote_exchangeId_fkey" FOREIGN KEY ("exchangeId") REFERENCES "LabProjectExchange"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "LabProjectVolunteer" ADD CONSTRAINT "LabProjectVolunteer_optin" CHECK (
  ("introKey" IS NULL) = ("introVersion" IS NULL)
);
ALTER TABLE "LabProjectExchange" ADD CONSTRAINT "LabProjectExchange_shape" CHECK (
  "firstId" COLLATE "C" < "secondId" COLLATE "C" AND "status" IN ('PENDING','DECLINED','OPEN','CLOSED')
  AND "expiresAt" > "createdAt" AND "expiresAt" <= "createdAt" + INTERVAL '7 days'
);
ALTER TABLE "LabProjectNote" ADD CONSTRAINT "LabProjectNote_bounds" CHECK (
  "position" BETWEEN 1 AND 10 AND length(trim("body")) BETWEEN 1 AND 280
);
ALTER TABLE "LabProjectReport" ADD CONSTRAINT "LabProjectReport_bounds" CHECK (
  "reason" IN ('PRESSURE','SPAM','HARASSMENT','PRIVACY') AND
  ("excerpt" IS NULL OR length("excerpt") BETWEEN 1 AND 280) AND
  "expiresAt" > "createdAt" AND "expiresAt" <= "createdAt" + INTERVAL '14 days'
);
