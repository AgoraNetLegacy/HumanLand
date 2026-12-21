// Strictly limits this experiment to an isolated devnet or Midnight testnets.
// Do not log the returned object: service URLs and wallet secrets may be sensitive.
export function networkConfig(env){
 const network=env.HUMANLAND_MIDNIGHT_NETWORK;
 if(network!=="local"&&network!=="preview"&&network!=="preprod")throw Error("Set HUMANLAND_MIDNIGHT_NETWORK to local, preview, or preprod; mainnet is not supported.");
 if(network==="local")return {networkId:"undeployed",walletNetworkId:"undeployed",indexer:"http://127.0.0.1:8088/api/v4/graphql",indexerWS:"ws://127.0.0.1:8088/api/v4/graphql/ws",node:"http://127.0.0.1:9944",nodeWS:"ws://127.0.0.1:9944",proofServer:"http://127.0.0.1:6300",faucet:undefined,secret:{kind:"seed",value:"0".repeat(63)+"1"}};
 const project=env.BLOCKFROST_PROJECT_ID?.trim(),prefix=network.toUpperCase(),seed=env[`MIDNIGHT_${prefix}_ALICE_SEED`]?.trim(),mnemonic=env[`MIDNIGHT_${prefix}_ALICE_MNEMONIC`]?.trim();
 if((network==="preprod"&&!project)||Boolean(seed)===Boolean(mnemonic))throw Error("The selected testnet requires exactly one test-wallet seed or mnemonic; Preprod also requires a Blockfrost project.");
 if(seed&&!/^[a-fA-F0-9]{64}$/.test(seed))throw Error("The test-wallet seed must be 64 hexadecimal characters.");
 if(network==="preview")return {networkId:"preview",walletNetworkId:"preview",indexer:"https://indexer.preview.midnight.network/api/v4/graphql",indexerWS:"wss://indexer.preview.midnight.network/api/v4/graphql/ws",node:"https://rpc.preview.midnight.network",nodeWS:"wss://rpc.preview.midnight.network",proofServer:"http://127.0.0.1:6300",faucet:"https://midnight-tmnight-preview.nethermind.dev/",secret:seed?{kind:"seed",value:seed}:{kind:"mnemonic",value:mnemonic.replace(/\s+/g," ")}};
 const query=`?project_id=${encodeURIComponent(project)}`;
 return {networkId:"preprod",walletNetworkId:"preprod",indexer:`https://midnight-preprod.blockfrost.io/api/v0${query}`,indexerWS:`wss://midnight-preprod.blockfrost.io/api/v0/ws${query}`,node:`https://rpc.midnight-preprod.blockfrost.io${query}`,nodeWS:`wss://rpc.midnight-preprod.blockfrost.io${query}`,proofServer:"http://127.0.0.1:6300",faucet:"https://midnight-tmnight-preprod.nethermind.dev/",secret:seed?{kind:"seed",value:seed}:{kind:"mnemonic",value:mnemonic.replace(/\s+/g," ")}};
}
export async function resolveNetworkConfig(env,readSeed){
 const target=env.HUMANLAND_MIDNIGHT_NETWORK;
 const configEnv={HUMANLAND_MIDNIGHT_NETWORK:target,BLOCKFROST_PROJECT_ID:env.BLOCKFROST_PROJECT_ID};
 if(target==='preview'||target==='preprod'){
  const prefix=target.toUpperCase(),seedKey=`MIDNIGHT_${prefix}_ALICE_SEED`,phraseKey=`MIDNIGHT_${prefix}_ALICE_MNEMONIC`;
  configEnv[seedKey]=env[seedKey];configEnv[phraseKey]=env[phraseKey];
  if(!configEnv[seedKey]&&!configEnv[phraseKey]){
   try{configEnv[seedKey]=await (readSeed||((network)=>import('./test-wallet.mjs').then(m=>m.readTestSeed(network))))(target)}catch{}
  }
 }
 return networkConfig(configEnv);
}
