import {caseValues} from "@/lib/values";
import {ValueLinks} from "@/app/components/value-links";
import {registerListing} from "@/lib/simulations/catalogue";
import {notFound} from "next/navigation";
import {demoEnabled} from "@/lib/demo";
import {WorkspaceFrame} from "../../components/navigation";
import SevenDays from "./seven-days";

export const dynamic="force-dynamic";
export const metadata={title:"Seven Days · HumanLand"};
export default function Page(){
  if(!demoEnabled())notFound();
  return <WorkspaceFrame active="projects" title="INSTITUTION PROJECTS">
    <main className="content product-content"><SevenDays/><ValueLinks entry={caseValues[registerListing.issueId]} why/></main>
  </WorkspaceFrame>;
}
