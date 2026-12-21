import { cp, rm } from 'node:fs/promises';
// Replace only generated output after a successful compiler run.
await rm('generated/contract', {recursive:true, force:true});
await cp('managed/fictional-turn/contract', 'generated/contract', {recursive:true});
