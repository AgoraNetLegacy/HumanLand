// Offline entry. No router, session, database, network or storage.
import {useState} from "react";
import {createRoot} from "react-dom/client";
import LastBus from "../app/projects/last-bus/last-bus";
import SevenDays from "../app/projects/seven-days/seven-days";
import {simulations,type Listing} from "../lib/simulations/catalogue";

const screens={"last-bus":LastBus,"seven-days":SevenDays};
function Practice(){
  const [selected,setSelected]=useState<Listing["slug"]>("seven-days");
  const Screen=screens[selected];
  return <>
    <nav aria-label="Choose a simulation" id="picker">
      {simulations.map(item=><button key={item.slug} aria-pressed={item.slug===selected}
        onClick={()=>setSelected(item.slug)}>{item.title}</button>)}
      <span>Switching resets your choices.</span>
    </nav>
    <Screen key={selected} offline/>
  </>;
}
createRoot(document.getElementById("root")!).render(<Practice/>);
