-- Existing sessions start with no assurance. No enrollment or vote is changed.
ALTER TABLE "PasskeyLabSession" ADD COLUMN "lastPresenceAt" TIMESTAMP(3);
ALTER TABLE "PasskeyLabMembership" ADD COLUMN "uncheckedTurns" INTEGER NOT NULL DEFAULT 0
  CHECK ("uncheckedTurns" BETWEEN 0 AND 6);
-- Invalidate legacy Turnstile receipts, which were not bound to a session.
DELETE FROM "LabParticipationCheckpoint" WHERE "provider" = 'TURNSTILE';
ALTER TABLE "LabParticipationCheckpoint" DROP CONSTRAINT "LabParticipationCheckpoint_session_binding",
  ADD CONSTRAINT "LabParticipationCheckpoint_session_binding"
  CHECK (("provider" IN ('PASSKEY','TURNSTILE')) = ("sessionId" IS NOT NULL));
