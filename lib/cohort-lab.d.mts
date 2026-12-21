import type { Prisma,PrismaClient,LabAdmissionCohort } from '@prisma/client';
export const COHORT_ID: string;
export function assertLocalCohort():void;
export function lockAdmission(tx:Prisma.TransactionClient):Promise<LabAdmissionCohort|null>;
export function createCohort(db:PrismaClient,capacity:number):Promise<{slot:number;code:string}[]>;
export function closeCohort(db:PrismaClient):Promise<void>;
export function cancelCohortSlot(db:PrismaClient,slot:number):Promise<void>;
