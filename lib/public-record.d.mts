export type PublicFinding = { version:number; summary:string; dissent:string; nextStep:string; publishedAt:string; invalidatedAt:string|null; tracking?:{kind:string;baseVersion:number|null;note:string|null;reviewAt:string} };
export type PublicRecord = { title:string; question:string; findings:PublicFinding[] };
export function canonicalJson(value: unknown): string;
export function validateRecord(record: unknown): PublicRecord;
export function recordDigest(record: PublicRecord): string;
export function createPublicRecord(record: PublicRecord): {format:string;record:PublicRecord;manifest:{algorithm:string;canonicalization:string;digest:string}};
export function verifyPublicRecord(document: unknown, expectedDigest?:string): {digest:string;matchedIndependentDigest:boolean};
