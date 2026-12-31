-- Existing counters may contain server-local rather than UTC expiration times.
-- Clear only transient request counters; memberships, turns and votes are unchanged.
DELETE FROM "LabRequestBudget";
