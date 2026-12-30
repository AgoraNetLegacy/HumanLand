-- Preserve earlier public editions and keep pre-change private drafts sealed.
ALTER TABLE "LabContractRevision" ADD COLUMN "series" TEXT NOT NULL DEFAULT 'legacy',
  ADD COLUMN "authorId" TEXT,
  ADD CONSTRAINT "contract_author" CHECK (("series" = 'legacy') = ("authorId" IS NULL));
CREATE UNIQUE INDEX "LabContractRevision_workshopId_series_revision_key" ON "LabContractRevision"("workshopId","series","revision");
CREATE UNIQUE INDEX "LabContractRevision_workshopId_series_edition_key" ON "LabContractRevision"("workshopId","series","edition");
CREATE UNIQUE INDEX "LabContractRevision_workshopId_authorId_revision_key" ON "LabContractRevision"("workshopId","authorId","revision");
DROP INDEX "LabContractRevision_workshopId_revision_key";
DROP INDEX "LabContractRevision_workshopId_edition_key";
