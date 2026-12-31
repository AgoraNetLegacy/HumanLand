CREATE TABLE "PasskeyLabMembership" (
 "id" TEXT NOT NULL, "accountId" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "PasskeyLabMembership_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "PasskeyLabMembership_accountId_key" ON "PasskeyLabMembership"("accountId");
ALTER TABLE "PasskeyLabMembership" ADD CONSTRAINT "PasskeyLabMembership_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "PasskeyLabAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;
CREATE TABLE "PasskeyLabInvite" (
 "id" TEXT NOT NULL, "issuedById" TEXT NOT NULL, "membershipId" TEXT, "expiresAt" TIMESTAMP(3) NOT NULL, "usedAt" TIMESTAMP(3), "revokedAt" TIMESTAMP(3),
 CONSTRAINT "PasskeyLabInvite_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "PasskeyLabInvite_membershipId_key" ON "PasskeyLabInvite"("membershipId");
CREATE INDEX "PasskeyLabInvite_expiresAt_idx" ON "PasskeyLabInvite"("expiresAt");
ALTER TABLE "PasskeyLabInvite" ADD CONSTRAINT "PasskeyLabInvite_issuedById_fkey" FOREIGN KEY ("issuedById") REFERENCES "PasskeyLabAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PasskeyLabInvite" ADD CONSTRAINT "PasskeyLabInvite_membershipId_fkey" FOREIGN KEY ("membershipId") REFERENCES "PasskeyLabMembership"("id") ON DELETE SET NULL ON UPDATE CASCADE;
