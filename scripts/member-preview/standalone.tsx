import {createRoot} from "react-dom/client";
import {Demo,useHashRoute} from "./index";

function Standalone(){
  const hash=useHashRoute();
  return <Demo hash={hash} standalone/>;
}

createRoot(document.getElementById("root")!).render(<Standalone/>);
