-- A shared, one-time accommodation. No requester, text or reason is collected.
ALTER TABLE "Round"
  ADD COLUMN "accessOriginalDeadline" TIMESTAMP(3),
  ADD COLUMN "accessExtendedAt" TIMESTAMP(3),
  ADD CONSTRAINT "Round_access_window" CHECK (
    ("accessOriginalDeadline" IS NULL AND "accessExtendedAt" IS NULL)
    OR ("accessOriginalDeadline" IS NOT NULL AND "accessExtendedAt" IS NOT NULL
      AND "accessExtendedAt" < "accessOriginalDeadline"
      AND "closesAt" >= "accessOriginalDeadline" + INTERVAL '24 hours')
  );
