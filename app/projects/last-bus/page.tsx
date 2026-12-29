import {caseValues} from "@/lib/values";
import {ValueLinks} from "@/app/components/value-links";
import {busListing} from "@/lib/simulations/catalogue";
import {notFound} from "next/navigation";
import {demoEnabled} from "@/lib/demo";
import {WorkspaceFrame} from "../../components/navigation";
import LastBus from "./last-bus";

export const dynamic="force-dynamic";
export const metadata={title:"The Last Bus · HumanLand"};
export default function Page(){
  if(!demoEnabled())notFound();
  return <WorkspaceFrame active="projects" title="INSTITUTION PROJECTS">
    <main className="content product-content"><LastBus/><ValueLinks entry={caseValues[busListing.issueId]} why/></main>
  </WorkspaceFrame>;
}
