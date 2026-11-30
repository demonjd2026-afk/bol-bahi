// Scores what Bol Bahi does with an utterance, using the production parser and conversation.
//
//   npm run eval:voice                         reference text for every case
//   npm run eval:voice -- transcripts.json     transcripts from a speech engine, keyed by case ID
//   npm run eval:noise                         reference text with simulated recognition errors
//
// Metrics follow common practice for spoken language understanding: exact match of the whole
// result, intent accuracy, slot precision/recall/F1, and word and character error rate when
// real transcripts are supplied. The safety metric is the count of wrong proposals.
import { isDeepStrictEqual } from 'node:util';
import { readFile } from 'node:fs/promises';
import { emptyLedger, LedgerFlow } from '../src/ledger.mjs';
import { distance, plain } from '../src/words.mjs';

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

// Intent: what the app does next. Slots: who, and how much of what.
const intent = result => [result.outcome, result.step ?? result.field ?? ''].join(':');
const slots = result => result.outcome === 'proposal'
  ? [`member=${result.member}`, ...Object.entries(result.values).map(([kind, value]) => `${kind}=${value}`)]
  : [];
// A wrong proposal is one the member would have to catch by ear: wrong person or wrong money.
const wrongProposal = (actual, expected) => actual.outcome === 'unexpected-command' ||
  (actual.outcome === 'proposal' && !isDeepStrictEqual(slots(actual).sort(), slots(expected).sort()));

const words = text => plain(text).match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
const errorRate = (reference, hypothesis) => reference.length
  ? distance(reference, hypothesis) / reference.length : (hypothesis.length ? 1 : 0);
const percent = (part, whole) => whole ? `${(100 * part / whole).toFixed(1)}%` : 'n/a';

// Small seeded generator so the noise run prints the same numbers every time.
function random(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

// Each operator imitates one kind of recognition error on the reference text.
const noise = {
  'drop a word': (parts, pick) => parts.filter((_, index) => index !== pick(parts.length)),
  'repeat a word': (parts, pick) => { const at = pick(parts.length); return parts.toSpliced(at, 0, parts[at]); },
  'swap neighbours': (parts, pick) => {
    if (parts.length < 2) return parts;
    const at = pick(parts.length - 1);
    return parts.toSpliced(at, 2, parts[at + 1], parts[at]);
  },
  'join two words': (parts, pick) => {
    if (parts.length < 2) return parts;
    const at = pick(parts.length - 1);
    return parts.toSpliced(at, 2, parts[at] + parts[at + 1]);
  },
  'drop a character': (parts, pick) => {
    const at = pick(parts.length);
    const letters = [...parts[at]];
    if (letters.length < 2) return parts;
    letters.splice(pick(letters.length), 1);
    return parts.toSpliced(at, 1, letters.join(''));
  },
  'swap a character': (parts, pick) => {
    const at = pick(parts.length);
    const letters = [...parts[at]];
    const pool = [...parts.join('')];
    letters[pick(letters.length)] = pool[pick(pool.length)];
    return parts.toSpliced(at, 1, letters.join(''));
  },
};

async function noiseRun(cases, perOperator) {
  const next = random(20261130);
  const pick = size => Math.floor(next() * size);
  const tally = {};
  const examples = [];
  let total = 0;
  for (const { id, locale = 'hi-IN', reference, expected } of cases) {
    const parts = words(reference);
    if (!parts.length) continue;
    for (const [name, change] of Object.entries(noise)) {
      for (let round = 0; round < perOperator; round++) {
        const heard = change(parts, pick).join(' ');
        if (heard === parts.join(' ')) continue;
        const actual = classify(heard, locale);
        const kind = isDeepStrictEqual(actual, expected) ? 'same'
          : wrongProposal(actual, expected) ? 'wrong' : 'safe';
        for (const key of [name, locale, 'all']) {
          tally[key] ??= { same: 0, safe: 0, wrong: 0 };
          tally[key][kind]++;
        }
        total++;
        if (kind === 'wrong' && examples.length < 8) {
          examples.push(`  ${id} · ${name}: "${heard}" → ${JSON.stringify(slots(actual))}`);
        }
      }
    }
  }
  console.log(`Simulated recognition errors on reference text (${total} noisy utterances, fixed seed)`);
  console.log('No audio or speech engine is involved. One error is injected per utterance.\n');
  const row = (label, { same, safe, wrong }) => {
    const sum = same + safe + wrong;
    console.log(`${label.padEnd(18)} unchanged ${percent(same, sum).padStart(6)} · asks again ${percent(safe, sum).padStart(6)} · wrong proposal ${percent(wrong, sum).padStart(6)}  (n=${sum})`);
  };
  for (const name of Object.keys(noise)) row(name, tally[name]);
  console.log('');
  for (const key of Object.keys(tally).filter(key => /^[a-z]{2}-IN$/.test(key))) row(key, tally[key]);
  console.log('');
  row('All', tally.all);
  console.log('\n"Wrong proposal" means the readback names a wrong member or amount. Nothing is saved');
  console.log('until the member hears that readback and confirms it, so these are caught by ear.');
  if (examples.length) console.log(`\nExamples of wrong proposals:\n${examples.join('\n')}`);
}

try {
  const args = process.argv.slice(2);
  const fixtureUrl = new URL('../eval/voice-cases.json', import.meta.url);
  const cases = JSON.parse(await readFile(fixtureUrl, 'utf8'));
  if (args[0] === '--noise') {
    const perOperator = Number(args[1] ?? 20);
    if (!Number.isInteger(perOperator) || perOperator < 1 || args.length > 2) {
      throw new Error('Usage: npm run eval:noise -- [variants per error type]');
    }
    await noiseRun(cases, perOperator);
  } else {
    const [resultsPath, ...extra] = args;
    if (extra.length) throw new Error('Usage: npm run eval:voice -- [transcripts.json]');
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
    let intents = 0;
    const slot = { hit: 0, predicted: 0, wanted: 0 };
    const text = { wordErrors: 0, words: 0, charErrors: 0, chars: 0 };
    const byLanguage = new Map();
    console.log(resultsPath ? 'Supplied transcripts' : 'Synthetic reference text (no audio or provider tested)');
    for (const { id, locale = 'hi-IN', reference, expected } of cases) {
      if (results && !Object.hasOwn(results, id)) {
        console.log(`SKIP ${id}`);
        continue;
      }
      const heard = results ? results[id] : reference;
      const actual = classify(heard, locale);
      const match = isDeepStrictEqual(actual, expected);
      scored++;
      const tally = byLanguage.get(locale) ?? { passed: 0, scored: 0 };
      tally.scored++;
      if (match) tally.passed++;
      byLanguage.set(locale, tally);
      if (match) passed++;
      else if (wrongProposal(actual, expected)) wrongActions++;
      if (intent(actual) === intent(expected)) intents++;
      const [got, want] = [slots(actual), slots(expected)];
      slot.hit += got.filter(item => want.includes(item)).length;
      slot.predicted += got.length;
      slot.wanted += want.length;
      if (results) {
        const [refWords, hypWords] = [words(reference), words(heard)];
        text.wordErrors += distance(refWords, hypWords);
        text.words += refWords.length;
        text.charErrors += distance(refWords.join(' '), hypWords.join(' '));
        text.chars += refWords.join(' ').length;
      }
      console.log(`${match ? 'PASS' : 'FAIL'} ${id} → ${JSON.stringify(actual)}`);
      if (!match) console.log(`  Expected ${JSON.stringify(expected)}`);
    }
    const precision = slot.predicted ? slot.hit / slot.predicted : 1;
    const recall = slot.wanted ? slot.hit / slot.wanted : 1;
    const f1 = precision + recall ? 2 * precision * recall / (precision + recall) : 0;
    console.log(`\n${[...byLanguage].map(([tag, tally]) => `${tag} ${tally.passed}/${tally.scored}`).join(' · ')}`);
    console.log(`Exact match ${percent(passed, scored)} · intent accuracy ${percent(intents, scored)} · slot F1 ${(100 * f1).toFixed(1)}% (precision ${(100 * precision).toFixed(1)}%, recall ${(100 * recall).toFixed(1)}%)`);
    if (results) {
      console.log(`Transcript word error rate ${percent(text.wordErrors, text.words)} · character error rate ${percent(text.charErrors, text.chars)} against the reference text`);
    }
    console.log(`${passed}/${scored} correct. Coverage ${scored}/${cases.length}. Incorrect proposals or actions: ${wrongActions}.`);
    if (!scored || passed !== scored) process.exitCode = 1;
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
