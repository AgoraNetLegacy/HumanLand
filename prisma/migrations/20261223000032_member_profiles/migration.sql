CREATE TABLE "LabMemberProfile" (
  "membershipId" TEXT PRIMARY KEY REFERENCES "PasskeyLabMembership"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "revision" TEXT NOT NULL,
  "avatar" TEXT NOT NULL,
  "bio" TEXT NOT NULL,
  "interests" TEXT[] NOT NULL,
  "shareAvatar" BOOLEAN NOT NULL DEFAULT false,
  "shareBio" BOOLEAN NOT NULL DEFAULT false,
  "shareInterests" BOOLEAN NOT NULL DEFAULT false
);
