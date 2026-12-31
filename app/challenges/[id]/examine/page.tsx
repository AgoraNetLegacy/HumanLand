import {notFound} from "next/navigation";
import {demoEnabled} from "@/lib/demo";
import {waterId} from "@/lib/issues/claim-review";
import {waterInquiry} from "@/lib/issues/water-inquiry";
import {WorkspaceFrame} from "../../../components/navigation";
import Investigation from "./investigation";

export const metadata={title:"Examine the Water claim · HumanLand"};
export const dynamic="force-dynamic";

export default async function Page({params}:{params:Promise<{id:string}>}){
  if(!demoEnabled()||(await params).id!==waterId)notFound();
  return <WorkspaceFrame active="challenges" title="WORLD CHALLENGES">
    <main className="content product-content">
      <Investigation inquiry={waterInquiry()}/>
    </main>
  </WorkspaceFrame>;
}
