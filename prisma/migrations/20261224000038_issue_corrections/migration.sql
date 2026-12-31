CREATE TABLE "LabIssueReview" (
  "id" TEXT PRIMARY KEY,
  "issueId" TEXT NOT NULL,
  "version" INTEGER NOT NULL CHECK ("version" > 1),
  "authorId" TEXT NOT NULL REFERENCES "PasskeyLabMembership"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "reviewerId" TEXT NOT NULL REFERENCES "PasskeyLabMembership"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "publisherId" TEXT NOT NULL REFERENCES "PasskeyLabMembership"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "revision" TEXT NOT NULL,
  "digest" TEXT NOT NULL,
  "preview" TEXT NOT NULL,
  "approved" TEXT,
  "reviewHold" BOOLEAN NOT NULL DEFAULT false,
  "publishHold" BOOLEAN NOT NULL DEFAULT false,
  "publishedAt" TIMESTAMP(3),
  CHECK ("authorId" <> "reviewerId" AND "authorId" <> "publisherId" AND "reviewerId" <> "publisherId"),
  CHECK ("approved" IS NULL OR ("approved" = "digest" AND NOT "reviewHold")),
  CHECK ("publishedAt" IS NULL OR ("approved" IS NOT NULL AND NOT "publishHold"))
);
CREATE INDEX "LabIssueReview_issueId_authorId_idx" ON "LabIssueReview" ("issueId","authorId");
CREATE INDEX "LabIssueReview_issueId_reviewerId_idx" ON "LabIssueReview" ("issueId","reviewerId");
CREATE INDEX "LabIssueReview_issueId_publisherId_idx" ON "LabIssueReview" ("issueId","publisherId");
CREATE UNIQUE INDEX "LabIssueReview_pending" ON "LabIssueReview" ("issueId","authorId") WHERE "publishedAt" IS NULL;

CREATE TABLE "LabIssueEdition" (
  "issueId" TEXT NOT NULL,
  "version" INTEGER NOT NULL CHECK ("version" > 1),
  "digest" TEXT NOT NULL,
  "document" TEXT NOT NULL,
  "releasedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("issueId","version")
);
