ALTER TABLE "PasskeyLabChallenge" ADD COLUMN "recoveryHash" TEXT;
CREATE TABLE "PasskeyLabRecoveryCode" (
 "id" TEXT NOT NULL, "accountId" TEXT NOT NULL, "expiresAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "PasskeyLabRecoveryCode_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "PasskeyLabRecoveryCode_accountId_key" ON "PasskeyLabRecoveryCode"("accountId");
ALTER TABLE "PasskeyLabRecoveryCode" ADD CONSTRAINT "PasskeyLabRecoveryCode_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "PasskeyLabAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;
