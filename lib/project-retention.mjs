// Reads filter expiry independently. Deleting exchanges cascades to all notes.
/** @param {import("@prisma/client").Prisma.TransactionClient} tx */
export async function purgeExpiredCollaboration(tx){
  const where={expiresAt:{lte:new Date()}};
  await tx.labProjectExchange.deleteMany({where});
  await tx.labProjectReport.deleteMany({where});
}
