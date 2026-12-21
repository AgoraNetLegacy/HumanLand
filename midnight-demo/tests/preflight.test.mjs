import { test } from 'node:test';
import assert from 'node:assert/strict';
import { summarizePreflight } from '../scripts/preflight.mjs';

test('preflight never claims a testnet demonstration when configuration exists but no network run is verified',()=>{
 const report=summarizePreflight({nodeVersion:'22.12.0',compilerVersion:'0.37.0',manifest:{'compiler-version':'0.37.0','runtime-version':'0.22.0'},hasProverKey:true,hasVerifierKey:true,proofPortListening:true,hasWalletConfig:true,hasBlockfrostProject:true});
 assert.equal(report.artifactsPresent,true);assert.equal(report.readyForTestnetDemonstration,false);
 assert.equal(report.experimentalNetworkHarnessPresent,true);assert.equal(report.publicTestnetExecutionVerified,false);assert.equal(report.walletFunded,'not checked');assert.equal(report.proofServerProtocol,'not checked');
});
test('preflight reports missing and incompatible prerequisites without exposing configuration values',()=>{
 const report=summarizePreflight({nodeVersion:'22.11.0',compilerVersion:'0.36.0',manifest:null,hasProverKey:false,hasVerifierKey:false,proofPortListening:false,hasWalletConfig:false,hasBlockfrostProject:false});
 assert.equal(report.nodeSupported,false);assert.equal(report.compilerVersionSupported,false);assert.equal(report.artifactsPresent,false);assert.equal(report.walletConfigurationPresent,false);assert.equal(report.readyForTestnetDemonstration,false);
});
