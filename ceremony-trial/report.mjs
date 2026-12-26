import { receiptSummary } from "./receipt-trial.mjs";
import { reserveSummary } from "./reserve.mjs";
import { comparison } from "./oversight.mjs";
import { results } from "./trial.mjs";
if (process.argv.length !== 2) throw Error("Fictional fixtures only. No input accepted.");
console.log(JSON.stringify({ fictional: true, verifiedHumanity: false, results: results(), oversight: comparison(), reserve: reserveSummary(), receipts: receiptSummary() }, null, 2));
