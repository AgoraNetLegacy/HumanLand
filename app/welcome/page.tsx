import {notFound} from "next/navigation";
import {demoEnabled} from "@/lib/demo";
import Landing from "./landing";

export const dynamic="force-dynamic";
export const metadata={title:"HumanLand · A public square for humans alone"};
export default function WelcomePage(){
  if(!demoEnabled())notFound();
  return <Landing preview={false} logo="/flower-of-life.svg"/>;
}
