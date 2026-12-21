// Strictly limits this experiment to an isolated devnet or Midnight Preprod.
// Do not log the returned object: the Preprod service URLs and secret are sensitive.
export function networkConfig(env){
 const network=env.HUMANLAND_MIDNIGHT_NETWORK;
 if(network!=="local"&&network!=="preprod")throw Error("Set HUMANLAND_MIDNIGHT_NETWORK to local or preprod; mainnet is not supported.");
 if(network==="local")return {networkId:"undeployed",walletNetworkId:"undeployed",indexer:"http://127.0.0.1:8088/api/v4/graphql",indexerWS:"ws://127.0.0.1:8088/api/v4/graphql/ws",node:"http://127.0.0.1:9944",nodeWS:"ws://127.0.0.1:9944",proofServer:"http://127.0.0.1:6300",faucet:undefined,secret:{kind:"seed",value:"0".repeat(63)+"1"}};
 const project=env.BLOCKFROST_PROJECT_ID?.trim(),seed=env.MIDNIGHT_PREPROD_ALICE_SEED?.trim(),mnemonic=env.MIDNIGHT_PREPROD_ALICE_MNEMONIC?.trim();
 if(!project||Boolean(seed)===Boolean(mnemonic))throw Error("Preprod requires a Blockfrost project and exactly one test-wallet seed or mnemonic.");
 if(seed&&!/^[a-fA-F0-9]{64}$/.test(seed))throw Error("The test-wallet seed must be 64 hexadecimal characters.");
 const query=`?project_id=${encodeURIComponent(project)}`;
 return {networkId:"preprod",walletNetworkId:"preprod",indexer:`https://midnight-preprod.blockfrost.io/api/v0${query}`,indexerWS:`wss://midnight-preprod.blockfrost.io/api/v0/ws${query}`,node:`https://rpc.midnight-preprod.blockfrost.io${query}`,nodeWS:`wss://rpc.midnight-preprod.blockfrost.io${query}`,proofServer:"http://127.0.0.1:6300",faucet:"https://midnight-tmnight-preprod.nethermind.dev/",secret:seed?{kind:"seed",value:seed}:{kind:"mnemonic",value:mnemonic.replace(/\s+/g," ")}};
}
