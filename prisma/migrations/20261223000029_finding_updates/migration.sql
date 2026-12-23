-- Null metadata preserves previously approved text and guided demo exports.
ALTER TABLE "PublicationDraft"
  ADD COLUMN "changeKind" TEXT,
  ADD COLUMN "changeNote" TEXT,
  ADD COLUMN "baseVersion" INTEGER,
  ADD CONSTRAINT "PublicationDraft_update_check" CHECK (
    CASE WHEN "changeKind" IS NULL OR "changeKind" = 'ORIGINAL'
      THEN "baseVersion" IS NULL AND "changeNote" IS NULL
      ELSE "changeKind" IN ('FOLLOW_UP','CORRECTION','REVISED')
        AND "baseVersion" IS NOT NULL AND "baseVersion" > 0
        AND "changeNote" IS NOT NULL AND length(trim("changeNote")) BETWEEN 1 AND 1000
    END
  );

ALTER TABLE "Finding"
  ADD COLUMN "changeKind" TEXT,
  ADD COLUMN "changeNote" TEXT,
  ADD COLUMN "baseVersion" INTEGER,
  ADD COLUMN "reviewAt" TIMESTAMP(3),
  ADD CONSTRAINT "Finding_update_check" CHECK (
    ("changeKind" IS NULL) = ("reviewAt" IS NULL) AND
    CASE WHEN "changeKind" IS NULL OR "changeKind" = 'ORIGINAL'
      THEN ("changeKind" IS NULL OR "version" = 1)
        AND "baseVersion" IS NULL AND "changeNote" IS NULL
      ELSE "changeKind" IN ('FOLLOW_UP','CORRECTION','REVISED')
        AND "baseVersion" IS NOT NULL AND "baseVersion" > 0 AND "baseVersion" = "version" - 1
        AND "changeNote" IS NOT NULL AND length(trim("changeNote")) BETWEEN 1 AND 1000
    END
  );
