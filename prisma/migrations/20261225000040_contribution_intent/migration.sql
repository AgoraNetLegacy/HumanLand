-- Widen the existing allowlist without reclassifying historical contributions.
ALTER TABLE "Contribution"
  DROP CONSTRAINT "Contribution_claim_type",
  ADD CONSTRAINT "Contribution_claim_type" CHECK ("claimType" IN (
    'UNCLASSIFIED', 'QUESTION', 'FIRSTHAND', 'OBSERVATION', 'EVIDENCE',
    'ASSUMPTION', 'HYPOTHESIS', 'COUNTERARGUMENT', 'PROPOSAL', 'EVALUATION'
  ));
