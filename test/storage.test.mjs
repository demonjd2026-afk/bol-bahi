import { test } from 'node:test';
import assert from 'node:assert/strict';
import { balances, emptyLedger, LedgerFlow } from '../src/ledger.mjs';
import { decodeLedger, openLedgerStorage, storageKey } from '../src/storage.mjs';

const legacy = {
  entries: [{ member: 'sunita', meeting: 'old', day: '2026-11-30', values: { saving: 50 } }],
  meeting: { id: 'old', stage: 'entries', attendance: { sunita: true } },
};

test('existing prototype records remain usable and reversals link to a stable legacy ID', () => {
  let stored;
  const flow = new LedgerFlow(decodeLedger(JSON.stringify(legacy)), { save: data => { stored = data; } });
  assert.equal(balances(flow.data).sunita.saving, 9400);
  flow.heard('Meeting shuru');
  flow.heard('Pichla galat hai');
  const restored = decodeLedger(JSON.stringify(stored));
  assert.equal(restored.entries.length, 1);
  assert.equal(restored.reversals[0].entry, 'legacy-0');
  assert.equal(balances(restored).sunita.saving, 9350);
});

test('invalid storage is rejected without modifying the original record', () => {
  const corrupt = JSON.stringify({ ...legacy, entries: [{ ...legacy.entries[0], values: { loan: -50 } }] });
  const area = { getItem: () => corrupt, setItem: () => assert.fail('Corrupt storage must be preserved') };
  assert.throws(() => openLedgerStorage(area), /Invalid saved entry/);
});

test('two tabs cannot overwrite a newer snapshot and unlocked writes are refused', async () => {
  let raw = null;
  const area = { getItem: () => raw, setItem: (_, value) => { raw = value; } };
  let queue = Promise.resolve();
  const locks = {
    request: (_, change) => {
      const run = queue.then(change);
      queue = run.catch(() => {});
      return run;
    },
  };
  const first = openLedgerStorage(area, locks);
  const stale = openLedgerStorage(area, locks);
  assert.throws(() => stale.save(emptyLedger()), /requires a lock/);
  const data = { ...emptyLedger(), ...legacy };
  const outcomes = await Promise.allSettled([
    first.run(() => first.save(data)),
    stale.run(() => stale.save(emptyLedger())),
  ]);
  assert.equal(outcomes[0].status, 'fulfilled');
  assert.equal(outcomes[1].status, 'rejected');
  assert.match(outcomes[1].reason.message, /another tab/);
  assert.deepEqual(openLedgerStorage(area, locks).data.entries, legacy.entries);
});

test('storage failure leaves both the committed balance and pending proposal intact until recovery', () => {
  const flow = new LedgerFlow(decodeLedger(JSON.stringify(legacy)), {
    save: () => { throw new Error('Quota exceeded'); },
  });
  flow.heard('Meeting shuru');
  flow.heard('Sunita 20 bachat');
  assert.throws(() => flow.heard('Haan'), /Quota exceeded/);
  assert.equal(balances(flow.data).sunita.saving, 9400);
  flow.interrupt();
  assert.equal(flow.phase, 'entries');
});

test('works without Web Locks on a plain HTTP address and still rejects a stale tab', async () => {
  const { memoryArea } = await import('../src/storage.mjs');
  const area = memoryArea();
  const first = openLedgerStorage(area, undefined);
  const second = openLedgerStorage(area, undefined);
  const updated = { ...first.data, meeting: { id: 'm1', stage: 'attendance', attendance: {} } };
  await first.run(() => first.save(updated));
  assert.equal(JSON.parse(area.getItem(storageKey)).meeting.id, 'm1');
  await assert.rejects(Promise.resolve().then(() => second.run(() => second.save(second.data))), /another tab/);
  assert.throws(() => first.save(updated), /requires a lock/);
});

test('a meeting id can be made without crypto.randomUUID', async () => {
  const { meetingId } = await import('../src/ledger.mjs');
  const original = Object.getOwnPropertyDescriptor(globalThis, 'crypto');
  Object.defineProperty(globalThis, 'crypto', {
    configurable: true,
    value: { getRandomValues: bytes => original.get.call(globalThis).getRandomValues(bytes) },
  });
  try {
    const [one, two] = [meetingId(), meetingId()];
    assert.match(one, /^[0-9a-f]{32}$/);
    assert.notEqual(one, two);
  } finally {
    Object.defineProperty(globalThis, 'crypto', original);
  }
});
