CREATE TABLE "PasskeyLabRound" ("id" TEXT NOT NULL, CONSTRAINT "PasskeyLabRound_pkey" PRIMARY KEY ("id"));
CREATE TABLE "PasskeyLabTurn" (
 "id" TEXT NOT NULL, "roundId" TEXT NOT NULL, "membershipId" TEXT NOT NULL, "requestId" TEXT NOT NULL, "body" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "PasskeyLabTurn_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "PasskeyLabTurn_roundId_membershipId_key" ON "PasskeyLabTurn"("roundId", "membershipId");
CREATE UNIQUE INDEX "PasskeyLabTurn_membershipId_requestId_key" ON "PasskeyLabTurn"("membershipId", "requestId");
ALTER TABLE "PasskeyLabTurn" ADD CONSTRAINT "PasskeyLabTurn_roundId_fkey" FOREIGN KEY ("roundId") REFERENCES "PasskeyLabRound"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PasskeyLabTurn" ADD CONSTRAINT "PasskeyLabTurn_membershipId_fkey" FOREIGN KEY ("membershipId") REFERENCES "PasskeyLabMembership"("id") ON DELETE CASCADE ON UPDATE CASCADE;
