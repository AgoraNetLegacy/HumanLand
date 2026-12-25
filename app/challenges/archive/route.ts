import {downloadLibrary} from "../../../lib/issues/download";

export const dynamic="force-dynamic";
export async function GET(request:Request){
  return downloadLibrary(request,"json");
}
