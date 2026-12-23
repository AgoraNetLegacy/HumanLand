import {PrismaClient} from "@prisma/client";
import {hasCommunityModels} from "../lib/community-models.mjs";

// Run in a new process after generation so the module cache cannot hide
// a stale installation. No database connection or data is needed.
const db=new PrismaClient();
if(!hasCommunityModels(db)) {
  console.error("This checkout still has an outdated Prisma client. Stop any running demo, then run npm ci && npm run demo in the HumanLand folder. Keep .data intact.");
  process.exitCode=1;
} else {
  console.log("Prisma client check passed for Circles and profiles.");
}
