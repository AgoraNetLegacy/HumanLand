import { WorkshopError } from "./workshop-error";
import { Prisma } from "@prisma/client";
export async function lockWorkshop(tx: Prisma.TransactionClient, id: string) {
  if(typeof id!=="string"||!id||id.length>128)throw new WorkshopError("Choose a valid workshop.",400);
  const rows = await tx.$queryRaw<Array<{id:string}>>`SELECT "id" FROM "Workshop" WHERE "id" = ${id} FOR UPDATE`;
  if (!rows.length) throw new WorkshopError("Workshop not found.",404);
}
