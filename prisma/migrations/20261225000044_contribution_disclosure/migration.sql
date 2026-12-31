-- An older contribution gives us no information about how it was written.
ALTER TABLE "Contribution" ADD COLUMN "assistance" TEXT NOT NULL DEFAULT 'UNDECLARED'
  CHECK ("assistance" IN ('UNDECLARED','OWN','AI_EDIT','AI_IDEAS','AI_BOTH'));
ALTER TABLE "ContributionRevision" ADD COLUMN "assistance" TEXT NOT NULL DEFAULT 'UNDECLARED'
  CHECK ("assistance" IN ('UNDECLARED','OWN','AI_EDIT','AI_IDEAS','AI_BOTH'));
