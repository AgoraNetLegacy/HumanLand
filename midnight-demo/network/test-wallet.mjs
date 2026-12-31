import { constants,closeSync,fchmodSync,fstatSync,lstatSync,mkdirSync,openSync,readFileSync,writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { dirname,join } from 'node:path';
import { fileURLToPath,pathToFileURL } from 'node:url';
import { faucetAddress } from './faucet-address.mjs';

const defaultDirectory=join(dirname(fileURLToPath(import.meta.url)),'..','..','.midnight-state');
function walletPath(network,directory){if(network!=='preview'&&network!=='preprod')throw Error('Only testnet wallets are supported.');return join(directory,`${network}.seed`)}
function secureDirectory(directory){
 mkdirSync(directory,{recursive:true,mode:0o700});const stat=lstatSync(directory);
 if(!stat.isDirectory()||stat.isSymbolicLink()||(stat.mode&0o077)!==0)throw Error('The test-wallet directory must be private and must not be a symbolic link.');
}
export function readTestSeed(network,directory=defaultDirectory){
 const path=walletPath(network,directory),dir=lstatSync(directory);
 if(!dir.isDirectory()||dir.isSymbolicLink()||(dir.mode&0o077)!==0)throw Error('The test-wallet directory must be private.');
 const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW);
 try{const stat=fstatSync(fd);if(!stat.isFile()||(stat.mode&0o077)!==0||stat.size>128)throw Error('The test-wallet file must be private and valid.');
  const seed=readFileSync(fd,'utf8').trim();if(!/^[a-f0-9]{64}$/.test(seed))throw Error('The test-wallet file is invalid.');return seed;
 }finally{closeSync(fd)}
}
export function createTestWallet(network,directory=defaultDirectory){
 const path=walletPath(network,directory);secureDirectory(directory);
 const bytes=randomBytes(32);let fd;
 try{
  const seed=bytes.toString('hex'),address=faucetAddress(network,seed);
  fd=openSync(path,constants.O_WRONLY|constants.O_CREAT|constants.O_EXCL|constants.O_NOFOLLOW,0o600);
  fchmodSync(fd,0o600);writeFileSync(fd,seed+'\n','utf8');
  return {network,address,path};
 }finally{if(fd!==undefined)closeSync(fd);bytes.fill(0)}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{if(process.argv.length!==2)throw Error('Pass no command-line arguments.');const result=createTestWallet(process.env.HUMANLAND_MIDNIGHT_NETWORK);console.log(JSON.stringify(result,null,2));console.log('Test tokens only. The seed file is unencrypted: keep it private and never share it.');}
 catch{console.error('Could not create the dedicated test wallet. Check the selected testnet, directory permissions, and whether its seed file already exists. No existing file was overwritten.');process.exitCode=1}
}
