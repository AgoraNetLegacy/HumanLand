-- Workshop history, revision history and the signed-in member's workshop list.
CREATE INDEX "Contribution_workshopId_createdAt_idx" ON "Contribution"("workshopId", "createdAt");
CREATE INDEX "ContributionRevision_contributionId_createdAt_idx" ON "ContributionRevision"("contributionId", "createdAt");
CREATE INDEX "WorkshopMember_memberId_workshopId_idx" ON "WorkshopMember"("memberId", "workshopId");
