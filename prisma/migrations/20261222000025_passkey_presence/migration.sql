-- Existing provider rows remain unbound. Passkey checks expire with the session.
ALTER TABLE "LabParticipationCheckpoint" ADD COLUMN "sessionId" TEXT,
  ADD CONSTRAINT "LabParticipationCheckpoint_sessionId_fkey"
    FOREIGN KEY ("sessionId") REFERENCES "PasskeyLabSession"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "LabParticipationCheckpoint_session_binding"
    CHECK (("provider" = 'PASSKEY') = ("sessionId" IS NOT NULL));
CREATE INDEX "LabParticipationCheckpoint_sessionId_idx" ON "LabParticipationCheckpoint"("sessionId");
