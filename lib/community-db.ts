import {hasInboxModels,hasCommunityModels,hasStewardshipModels} from "./community-models.mjs";
import {Prisma, type PrismaClient} from "@prisma/client";
import {WorkshopError} from "./workshop-error";

export class CommunityUpdateRequired extends WorkshopError {
  constructor() {
    super("Circles, profiles and Inbox need a local database update. Stop the demo with Control + C, run npm run demo in HumanLand and reopen this page.",503);
  }
}

export async function communityTransaction<T>(
  db:PrismaClient,
  work:(tx:Prisma.TransactionClient)=>Promise<T>,
  options?:{isolationLevel:Prisma.TransactionIsolationLevel}
):Promise<T> {
  try {
    return await db.$transaction(async tx=>{
      if(!hasCommunityModels(tx)||!hasStewardshipModels(tx)||!hasInboxModels(tx))throw new CommunityUpdateRequired();
      return work(tx);
    },options);
  } catch(error) {
    // A current client against an older database fails at query time.
    if(error instanceof Prisma.PrismaClientKnownRequestError &&
      (error.code==="P2021" || error.code==="P2022"))throw new CommunityUpdateRequired();
    throw error;
  }
}

export function updateOnly(error:unknown):undefined {
  if(error instanceof CommunityUpdateRequired)return undefined;
  throw error;
}
