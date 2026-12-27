import {cookies, headers} from "next/headers";
import {db} from "@/lib/db";
import {getLabSession, passkeyLabConfig} from "@/lib/passkey-lab";

// Use the same origin boundary as Explore. The public example does not require
// an account and receives no visitor state from the server.
export async function readerAccount() {
  const secret = (await cookies()).get("humanland-passkey-lab-session")?.value;
  if (!secret || (await headers()).get("host") !== new URL(passkeyLabConfig().origin).host) return;
  return (await getLabSession(db,secret))?.handle;
}
