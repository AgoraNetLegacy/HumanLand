import {Prisma,type PrismaClient} from "@prisma/client";
import {COHORT_ID} from "./cohort-lab.mjs";
import {hasMembershipModels} from "./community-models.mjs";
import {WorkshopError} from "./workshop-error";

export class MembershipUpdateRequired extends WorkshopError {
  constructor() {
    super("Membership needs a local update. Stop the demo with Control + C and run npm ci && npm run demo in HumanLand. Keep .data intact.",503);
  }
}

export function requireMembershipClient(db:PrismaClient) {
  if(!hasMembershipModels(db))throw new MembershipUpdateRequired();
}

export async function readMembershipPolicy(db:PrismaClient) {
  requireMembershipClient(db);
  try {
    const cohort=await db.labAdmissionCohort.findUnique({
      where:{id:COHORT_ID},
      select:{capacity:true,closedAt:true,witnessed:true,releasedAt:true}
    });
    // Only a successful lookup with no cohort allows guided self-enrollment.
    if(!cohort)return null;
    return {
      capacity:cohort.witnessed && !cohort.releasedAt ? null : cohort.capacity,
      closed:!!cohort.closedAt
    };
  } catch(error) {
    if(error instanceof Prisma.PrismaClientKnownRequestError &&
      (error.code==="P2021" || error.code==="P2022"))throw new MembershipUpdateRequired();
    throw error;
  }
}
