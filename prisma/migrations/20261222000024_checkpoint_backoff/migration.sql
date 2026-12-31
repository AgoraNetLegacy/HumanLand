ALTER TABLE "LabParticipationCheckpoint"
 ADD COLUMN "failedAnswers" INTEGER NOT NULL DEFAULT 0,
 ADD COLUMN "retryAt" TIMESTAMP(3),
 ADD CONSTRAINT "checkpoint_failed_answers_range" CHECK ("failedAnswers" BETWEEN 0 AND 2);
