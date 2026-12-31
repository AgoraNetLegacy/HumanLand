import { readFile,stat } from 'node:fs/promises';
import { verifyScopeEvidence } from './scope.mjs';
try{
 if(process.argv.length!==3)throw Error('Usage: node network/verify-scope-evidence.mjs <fictional-evidence.json>');
 const file=process.argv[2];if((await stat(file)).size>1024*1024)throw Error('Fictional evidence exceeds the 1 MiB limit.');
 const result=verifyScopeEvidence(JSON.parse(await readFile(file,'utf8')));
 console.log(JSON.stringify(result,null,2));
 console.log('Internal consistency only. Inspect an independently agreed mapping and ledger receipts before claiming actual network verification.');
}catch(error){console.error(error instanceof Error?error.message:'Evidence check failed.');process.exitCode=1}
