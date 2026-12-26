import type {Prisma} from "@prisma/client";

type Tx=Prisma.TransactionClient;

// Retain the pair and request time only until expiry to enforce the cooldown.
// An unblock, new volunteer offer or re-enrollment never restores any text.
export async function closeExchanges(tx:Tx,where:Prisma.LabProjectExchangeWhereInput){
  const closed=await tx.labProjectExchange.updateManyAndReturn({
    where:{AND:[where,{status:{not:"CLOSED"}}]},data:{status:"CLOSED"},select:{id:true}
  });
  if(closed.length)await tx.labProjectNote.deleteMany({where:{exchangeId:{in:closed.map(c=>c.id)}}});
}

export async function stopIntroductions(tx:Tx,scope:{workshopId?:string;membershipId?:string}){
  const {workshopId,membershipId}=scope;
  if(!workshopId&&!membershipId)throw new Error("Introduction closure needs a scope.");
  await tx.labProjectVolunteer.updateMany({where:{workshopId,membershipId,introKey:{not:null}},
    data:{introKey:null,introVersion:null}});
  await closeExchanges(tx,{workshopId,OR:membershipId?[{firstId:membershipId},{secondId:membershipId}]:undefined});
}
