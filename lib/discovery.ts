import type { PrismaClient } from "@prisma/client";

export type PublicListing = {
  id: string;
  title: string;
  question: string;
  version: number;
  publishedAt: string;
  underReview: boolean;
};

// Never retrieve membership, private drafts, contributions, framing or accounts for discovery.
// A workshop only enters the public directory when it has a consented published finding.
export async function listPublicRecords(db: PrismaClient): Promise<PublicListing[]> {
  const results = await db.workshop.findMany({
    where: { findings: { some: {} } },
    select: {
      id: true, title: true, question: true,
      findings: { orderBy: { version: "desc" }, take: 1,
        select: { version: true, publishedAt: true, invalidatedAt: true } },
    },
  });
  return results.flatMap(({id,title,question,findings}) => {
    const f = findings[0];
    return f ? [{id,title,question,version:f.version,publishedAt:f.publishedAt.toISOString(),underReview:!!f.invalidatedAt}] : [];
  }).sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt)||a.id.localeCompare(b.id));
}
