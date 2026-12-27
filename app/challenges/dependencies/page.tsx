import {notFound} from "next/navigation";
import {demoEnabled} from "@/lib/demo";
import {issues} from "@/lib/investigations/review-targets";
import {WorkspaceFrame} from "../../components/navigation";
import {readerAccount} from "../../components/reader-account";
import Analysis from "./analysis";

export const dynamic="force-dynamic";
export const metadata={title:"Who decides? · HumanLand"};

export default async function Page({searchParams}:{searchParams:Promise<{topic?:string}>}){
  if(!demoEnabled())notFound();
  const {topic="question-housing-affordability"}=await searchParams;
  const issue=issues.find(item=>item.topic===topic);
  if(!issue)notFound();
  return <WorkspaceFrame active="challenges" title="WORLD CHALLENGES" account={await readerAccount()}>
    <Analysis key={topic} issue={issue}/>
  </WorkspaceFrame>;
}
