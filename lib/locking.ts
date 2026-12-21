import { Prisma } from "@prisma/client";
export async function lockWorkshop(tx: Prisma.TransactionClient, id: string) {
  const rows = await tx.$queryRaw<Array<{id:string}>>`SELECT "id" FROM "Workshop" WHERE "id" = ${id} FOR UPDATE`;
  if (!rows.length) throw new Error("Workshop not found.");
}
