-- Only a single shared flag. Do not associate the request with a voter or choice.
ALTER TABLE "LabPoll"
  ADD COLUMN "extensionRequested" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "originalClosesAt" TIMESTAMP(3),
  ADD COLUMN "extendedAt" TIMESTAMP(3),
  ADD CONSTRAINT "LabPoll_extension_policy" CHECK (
    (NOT "extensionRequested" OR "checkpointProvider" <> 'OFF')
    AND (
      ("originalClosesAt" IS NULL AND "extendedAt" IS NULL)
      OR ("originalClosesAt" IS NOT NULL AND "extendedAt" IS NOT NULL
          AND "extendedAt" < "originalClosesAt"
          AND "closesAt" = "originalClosesAt" + INTERVAL '24 hours'
          AND "closedAt" IS NULL AND "checkpointProvider" <> 'OFF')
    )
  );
