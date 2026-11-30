import { isDeepStrictEqual } from 'node:util';
import { readFile } from 'node:fs/promises';
import { emptyLedger, LedgerFlow } from '../src/ledger.mjs';

const clarificationSteps = new Set(['name', 'amount']);
const proposalSteps = new Set(['confirm', 'approve', 'sure', 'duplicate']);

function classify(transcript, locale) {
  const data = {
    ...emptyLedger(),
    meeting: { id: 'evaluation', stage: 'entries', attendance: {} },
  };
  // Each utterance starts from a fresh fictional meeting held entirely in memory.
  const flow = new LedgerFlow(data, { locale, save: () => {} });
  flow.heard('Meeting shuru');
  flow.heard(transcript);
  if (clarificationSteps.has(flow.phase)) return { outcome: 'clarify', field: flow.phase };
  if (proposalSteps.has(flow.phase)) {
    return {
      outcome: 'proposal',
      member: flow.pending.member.id,
      values: flow.pending.values,
      step: flow.phase,
    };
  }
  if (flow.phase !== 'entries') return { outcome: 'unexpected-command', step: flow.phase };
  return { outcome: 'retry' };
}

try {
  const [resultsPath, ...extra] = process.argv.slice(2);
  if (extra.length) throw new Error('Usage: npm run eval:voice -- [transcripts.json]');
  const fixtureUrl = new URL('../eval/voice-cases.json', import.meta.url);
  const cases = JSON.parse(await readFile(fixtureUrl, 'utf8'));
  const results = resultsPath ? JSON.parse(await readFile(resultsPath, 'utf8')) : null;
  if (resultsPath && (!results || Array.isArray(results) || typeof results !== 'object')) {
    throw new Error('Transcript file must be a JSON object keyed by case ID.');
  }
  if (results) {
    for (const [id, text] of Object.entries(results)) {
      if (!cases.some(item => item.id === id) || typeof text !== 'string') {
        throw new Error(`Unknown case or invalid transcript: ${id}`);
      }
    }
  }

  let passed = 0;
  let scored = 0;
  let wrongActions = 0;
  const byLanguage = new Map();
  console.log(resultsPath ? 'Supplied transcripts' : 'Synthetic reference text (no audio or provider tested)');
  for (const { id, locale, reference, expected } of cases) {
    if (results && !Object.hasOwn(results, id)) {
      console.log(`SKIP ${id}`);
      continue;
    }
    const actual = classify(results ? results[id] : reference, locale);
    const match = isDeepStrictEqual(actual, expected);
    scored++;
    const tally = byLanguage.get(locale ?? 'hi-IN') ?? { passed: 0, scored: 0 };
    tally.scored++;
    if (match) tally.passed++;
    byLanguage.set(locale ?? 'hi-IN', tally);
    if (match) passed++;
    else if (['proposal', 'unexpected-command'].includes(actual.outcome)) wrongActions++;
    console.log(`${match ? 'PASS' : 'FAIL'} ${id} → ${JSON.stringify(actual)}`);
    if (!match) console.log(`  Expected ${JSON.stringify(expected)}`);
  }
  console.log(`\n${[...byLanguage].map(([tag, tally]) => `${tag} ${tally.passed}/${tally.scored}`).join(' · ')}`);
  console.log(`${passed}/${scored} correct. Coverage ${scored}/${cases.length}. Incorrect proposals or actions: ${wrongActions}.`);
  if (!scored || passed !== scored) process.exitCode = 1;
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
