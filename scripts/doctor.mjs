import {fileURLToPath} from "node:url";
import {inspectSetup,setupReport} from "./demo-setup.mjs";

try {
  const checks=await inspectSetup(fileURLToPath(new URL("../",import.meta.url)));
  console.log(setupReport(checks));
  if (checks.every(check=>check.ok)) {
    console.log("Ready to try npm run demo. Startup will regenerate Prisma, apply local migrations and check the guest pages.");
  } else {
    console.error("Keep .data intact. Resolve the checks above and run npm run doctor again.");
    process.exitCode=1;
  }
} catch {
  console.error("Could not read the project setup. Check package-lock.json in the HumanLand checkout.");
  process.exitCode=1;
}
