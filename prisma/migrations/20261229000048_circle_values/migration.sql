-- Empty means the topic's suggested values. No member preferences or historical
-- editions are rewritten. Only explicit steward choices belong in these arrays.
ALTER TABLE "LabCircle" ADD COLUMN "valueIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "LabCircleRevision" ADD COLUMN "valueIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
