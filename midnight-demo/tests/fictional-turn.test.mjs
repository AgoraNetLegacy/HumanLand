// Executes the compiled Compact contract locally. This does not make proofs or transactions.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createConstructorContext, createCircuitContext, sampleContractAddress } from '@midnight-ntwrk/compact-runtime';
import { Contract, ledger, pureCircuits } from '../generated/contract/index.js';

// Public test values, deliberately unsuitable for real credentials.
const alice = new Uint8Array(32).fill(1);
const ben = new Uint8Array(32).fill(2);
const casey = new Uint8Array(32).fill(3);
const outsider = new Uint8Array(32).fill(4);
const witnesses = {
  secretKey: ({ privateState }) => [privateState, privateState.secret],
  findAuthPath: ({ privateState, ledger: state }, key) => {
    const path = state.admitted.findPathForLeaf(privateState.stolenPath ? pureCircuits.publicKey(alice) : key);
    if (!path) throw new Error('credential not admitted');
    return [privateState, path];
  },
};
async function setup(round = 1) {
  const contract = new Contract(witnesses);
  const initial = await contract.initialState(createConstructorContext({secret: alice}, '0'.repeat(64)),
    pureCircuits.publicKey(alice), pureCircuits.publicKey(ben), pureCircuits.publicKey(casey), new Uint8Array(32).fill(round));
  const context = createCircuitContext({circuitId: 'useTurn', contractAddress: sampleContractAddress(), coinPublicKeyOrZswapState: initial.currentZswapLocalState, contractState: initial.currentContractState, privateState: initial.currentPrivateState});
  return { contract, context };
}
async function act(instance, secret, stolenPath = false) {
  const ctx = { ...instance.context, callContext: { ...instance.context.callContext, currentPrivateState: {secret, stolenPath} } };
  const result = await instance.contract.impureCircuits.useTurn(ctx);
  instance.context = result.context;
}

test('fixed cohort: first use, duplicate, outsider and peer', async () => {
  const a = await setup();
  await act(a, alice);
  assert.equal(ledger(a.context.callContext.currentQueryContext.state).spent.size(), 1n);
  await assert.rejects(() => act(a, alice), /turn already used/);
  await assert.rejects(() => act(a, outsider), /credential not admitted/);
  await assert.rejects(() => act(a, outsider, true), /path is not for this key/);
  await act(a, ben);
  assert.equal(ledger(a.context.callContext.currentQueryContext.state).spent.size(), 2n);
});
test('same credential gets a fresh allowance in a separate scoped deployment', async () => {
  const a = await setup(1);
  const b = await setup(2);
  await act(a, alice);
  await act(b, alice);
  assert.equal(ledger(b.context.callContext.currentQueryContext.state).spent.size(), 1n);
  const [first] = ledger(a.context.callContext.currentQueryContext.state).spent;
  const [second] = ledger(b.context.callContext.currentQueryContext.state).spent;
  assert.notDeepEqual(first, second);
});
