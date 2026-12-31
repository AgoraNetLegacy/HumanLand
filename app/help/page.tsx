import {notFound} from "next/navigation";
import {demoEnabled} from "@/lib/demo";
import {WorkspaceFrame} from "../components/navigation";
import {readerAccount} from "../components/reader-account";
import Guide from "./guide";
import s from "./help.module.css";

export const dynamic="force-dynamic";
export default async function Help({searchParams}:{searchParams:Promise<{topic?:string,tour?:string}>}){
  if(!demoEnabled())notFound();
  const {topic,tour}=await searchParams;
  return <WorkspaceFrame active="help" title="HELP CENTRE" account={await readerAccount()}>
    <main className={"content product-content "+s.page}>
      <h1>How can we help?</h1>
      <Guide topic={topic} start={tour==="1"} enabled={process.env.HUMANLAND_HELP_QWEN==="1"}/>
    </main>
  </WorkspaceFrame>;
}
