// Run only in the temporary database created by the isolated suite.
import {runIsolatedSuite} from "./isolated-suite.mjs";
await runIsolatedSuite("upgrade");
