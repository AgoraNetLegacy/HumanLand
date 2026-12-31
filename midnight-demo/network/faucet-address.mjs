import { Buffer } from 'node:buffer';
import { pathToFileURL } from 'node:url';
import { HDWallet,Roles,createKeystore } from '@midnightntwrk/wallet-sdk';

// Offline address derivation for a dedicated test-only wallet. Never accepts a
// secret as a command-line argument, and never prints or stores the seed.
export function faucetAddress(network,seedHex){
 if(network!=='preview'&&network!=='preprod')throw Error('Choose Preview or Preprod; mainnet is unsupported.');
 if(typeof seedHex!=='string'||!/^[0-9a-fA-F]{64}$/.test(seedHex))throw Error('A 64-character test-wallet seed is required.');
 const seed=Buffer.from(seedHex,'hex');const hd=HDWallet.fromSeed(seed);
 if(hd.type!=='seedOk'){seed.fill(0);throw Error('The test-wallet seed is invalid.')}
 try{
  const derived=hd.hdWallet.selectAccount(0).selectRoles([Roles.NightExternal]).deriveKeysAt(0);
  if(derived.type!=='keysDerived')throw Error('Test-wallet address derivation failed.');
  return createKeystore({kind:'schnorr',secret:derived.keys[Roles.NightExternal]},network).getBech32Address().asString();
 }finally{hd.hdWallet.clear();seed.fill(0)}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  if(process.argv.length!==2)throw Error('Pass no command-line arguments.');
  const network=process.env.HUMANLAND_MIDNIGHT_NETWORK,prefix=network?.toUpperCase();
  if(process.env[`MIDNIGHT_${prefix}_ALICE_MNEMONIC`])throw Error('Use the wallet application to display an address for a mnemonic.');
  let seed=process.env[`MIDNIGHT_${prefix}_ALICE_SEED`];
  if(!seed)seed=(await import('./test-wallet.mjs')).readTestSeed(network);
  console.log(faucetAddress(network,seed));
 }catch{console.error('Could not derive the testnet address. Set the selected testnet and its dedicated seed in the local environment.');process.exitCode=1}
}
