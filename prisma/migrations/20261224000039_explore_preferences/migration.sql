CREATE TABLE "LabExplorePreference" (
  "membershipId" TEXT PRIMARY KEY REFERENCES "PasskeyLabMembership"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "revision" TEXT NOT NULL,
  "topics" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "region" TEXT,
  "newest" BOOLEAN NOT NULL DEFAULT false,
  "pinnedIssue" TEXT,
  "pinnedVersion" INTEGER,
  CHECK (("pinnedIssue" IS NULL AND "pinnedVersion" IS NULL) OR
    ("pinnedIssue" IS NOT NULL AND "pinnedVersion" IS NOT NULL AND "pinnedVersion" > 0))
);
