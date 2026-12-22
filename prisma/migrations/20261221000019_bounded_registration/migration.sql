ALTER TABLE "PasskeyLabChallenge" ADD COLUMN "invitationHash" TEXT;
CREATE INDEX "PasskeyLabChallenge_invitationHash_idx" ON "PasskeyLabChallenge"("invitationHash");
ALTER TABLE "PasskeyLabChallenge" ADD CONSTRAINT "PasskeyLabChallenge_registration_invite" CHECK ("invitationHash" IS NULL OR "purpose" = 'REGISTER');
