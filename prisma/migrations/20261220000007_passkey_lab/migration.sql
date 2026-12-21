CREATE TABLE "PasskeyLabAccount" (
 "id" TEXT NOT NULL, "handle" TEXT NOT NULL, "credentialId" TEXT NOT NULL, "publicKey" BYTEA NOT NULL,
 "counter" BIGINT NOT NULL DEFAULT 0, "transports" TEXT[] DEFAULT ARRAY[]::TEXT[],
 CONSTRAINT "PasskeyLabAccount_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "PasskeyLabAccount_handle_key" ON "PasskeyLabAccount"("handle");
CREATE UNIQUE INDEX "PasskeyLabAccount_credentialId_key" ON "PasskeyLabAccount"("credentialId");
CREATE TABLE "PasskeyLabChallenge" (
 "id" TEXT NOT NULL, "purpose" TEXT NOT NULL, "handle" TEXT NOT NULL, "challenge" TEXT NOT NULL, "expiresAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "PasskeyLabChallenge_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "PasskeyLabChallenge_expiresAt_idx" ON "PasskeyLabChallenge"("expiresAt");
CREATE TABLE "PasskeyLabSession" (
 "id" TEXT NOT NULL, "accountId" TEXT NOT NULL, "expiresAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "PasskeyLabSession_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "PasskeyLabSession_expiresAt_idx" ON "PasskeyLabSession"("expiresAt");
ALTER TABLE "PasskeyLabSession" ADD CONSTRAINT "PasskeyLabSession_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "PasskeyLabAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;
