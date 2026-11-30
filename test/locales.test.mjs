import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getInterface, languageOptions } from '../src/interface.mjs';
import { languages } from '../src/languages.mjs';
import { balances, emptyLedger, LedgerFlow } from '../src/ledger.mjs';
import { packs } from '../src/locales/index.mjs';
import { amount, lexicon, plain, tokens } from '../src/words.mjs';

const tags = languageOptions.map(([tag]) => tag);

function session(locale) {
  let saved = emptyLedger();
  const flow = new LedgerFlow(saved, {
    locale,
    save: updated => { saved = structuredClone(updated); },
    id: () => 'demo-meeting',
  });
  return { flow, ui: getInterface(locale), saved: () => saved };
}

// Walks roll call with the spoken "present" example and returns a meeting ready for entries.
function meeting(locale) {
  const demo = session(locale);
  const { flow, ui } = demo;
  flow.heard(ui.examples.home[0][0]);
  assert.equal(flow.phase, 'attendance', `${locale} start command`);
  for (let member = 0; member < 5; member++) flow.heard(ui.examples.attendance[0][0]);
  assert.equal(flow.phase, 'entries', `${locale} roll call`);
  return demo;
}

test('seven languages are offered and each has complete speech and screen text', () => {
  assert.deepEqual(tags, ['hi-IN', 'bn-IN', 'te-IN', 'ta-IN', 'kn-IN', 'ml-IN', 'or-IN']);
  const speechKeys = Object.keys(languages['hi-IN']).sort();
  const hindi = getInterface('hi-IN');
  const cash = { expected: 250, difference: -50, result: 'discrepant' };
  for (const tag of tags) {
    const speech = languages[tag];
    const ui = getInterface(tag);
    assert.equal(speech.tag, tag);
    assert.deepEqual(Object.keys(speech).filter(key => key !== 'nameForms').sort(), speechKeys, `${tag} speech keys`);
    assert.deepEqual(Object.keys(ui).sort(), Object.keys(hindi).sort(), `${tag} screen keys`);
    assert.deepEqual(Object.keys(ui.text).sort(), Object.keys(hindi.text).sort(), `${tag} labels`);
    assert.deepEqual(Object.keys(ui.examples).sort(), Object.keys(hindi.examples).sort(), `${tag} examples`);
    assert.deepEqual(Object.keys(ui.attendance).sort(), Object.keys(hindi.attendance).sort());
    const spoken = [
      speech.money(50), speech.rollCall('A'), speech.options(['A', 'B']), speech.balance('A', 1, 2, 3),
      speech.balance('A', 1, 0, 0), speech.duplicate('A', 'x'), speech.anomaly('A', 'x', true, 40),
      speech.approve('A', 5000), speech.confirm('A', 'x', 1, 2), speech.saved('A'), speech.undo('A', 'x'),
      speech.cashQuestion(250, 5000), speech.cashQuestion(250, 0), speech.cashConfirm(200),
      speech.cashMismatch(-50), speech.cashMismatch(50), speech.summary(cash),
      speech.summary({ expected: 250, difference: 0, result: 'matched' }),
      speech.summary({ expected: 250, difference: null, result: 'unverified' }),
      ...Object.values(speech).filter(value => typeof value === 'string'),
    ];
    for (const line of spoken) {
      assert.equal(typeof line, 'string');
      assert.ok(line.trim().length > 0, `${tag} empty prompt`);
      assert.doesNotMatch(line, /undefined|NaN|null|\[object/, `${tag}: ${line}`);
    }
    assert.match(speech.anomaly('A', 'x', false, 40), /40/);
    assert.match(speech.cashQuestion(250, 5000), /5000/);
  }
});

test('no word carries two meanings across the merged vocabulary', () => {
  for (const word of lexicon.numbers.keys()) {
    assert.ok(!lexicon.canonical.has(word), `${word} is both a number and a command word`);
    assert.ok(!lexicon.compounds.has(word), `${word} is both a number and a compound`);
  }
  for (const word of lexicon.compounds.keys()) {
    assert.ok(!lexicon.canonical.has(word), `${word} is both a compound and a command word`);
  }
  for (const pack of packs) {
    for (const [key, words] of Object.entries(pack.lexicon.aliases)) {
      for (const word of words.split(/\s+/)) {
        assert.equal(lexicon.canonical.get(plain(word)), key, `${pack.tag} ${word}`);
      }
    }
    for (const [word, value] of pack.lexicon.numbers) {
      assert.equal(lexicon.numbers.get(plain(word)), value, `${pack.tag} ${word}`);
    }
    // A member's name must never be read as a command, a number or another member.
    const forms = Object.entries({ ...pack.names }).map(([id, name]) => [id, [name, ...(pack.nameForms[id] ?? [])]]);
    const seen = new Map();
    for (const [id, names] of forms) {
      for (const name of names.map(plain)) {
        assert.ok(!lexicon.canonical.has(name) && !lexicon.numbers.has(name), `${pack.tag} ${name}`);
        assert.ok(!seen.has(name) || seen.get(name) === id, `${pack.tag} ${name} names two members`);
        seen.set(name, id);
      }
    }
  }
});

test('number words parse to exact rupees in every new language', () => {
  for (const [spoken, value] of [
    // Telugu
    ['యాభై', 50], ['రెండు వందలు', 200], ['ఐదు వేలు', 5000], ['ఇరవై ఐదు', 25], ['వెయ్యి', 1000],
    ['రెండు వేల ఐదు వందల యాభై', 2550], ['పదిహేను వందలు', 1500], ['౫౦', 50], ['ఒక లక్ష', 100000],
    // Tamil
    ['ஐம்பது', 50], ['இருநூறு', 200], ['ஐயாயிரம்', 5000], ['இருபத்தைந்து', 25], ['இருபத்து மூன்று', 23],
    ['ஆயிரத்து ஐநூறு', 1500], ['தொள்ளாயிரம்', 900], ['தொண்ணூற்றொன்பது', 99], ['௫௦', 50], ['நூறு', 100],
    // Kannada
    ['ಐವತ್ತು', 50], ['ಇನ್ನೂರು', 200], ['ಐದು ಸಾವಿರ', 5000], ['ಇಪ್ಪತ್ತೈದು', 25], ['ಇಪ್ಪತ್ಮೂರು', 23],
    ['ಒಂದು ಸಾವಿರದ ಐನೂರು', 1500], ['ತೊಂಬತ್ತೊಂಬತ್ತು', 99], ['೫೦', 50], ['ನೂರು', 100],
    // Malayalam
    ['അമ്പത്', 50], ['ഇരുനൂറ്', 200], ['അയ്യായിരം', 5000], ['ഇരുപത്തിയഞ്ച്', 25], ['ഇരുപത്തഞ്ച്', 25],
    ['ആയിരത്തി അഞ്ഞൂറ്', 1500], ['തൊണ്ണൂറ്റിയൊമ്പത്', 99], ['൫൦', 50], ['നൂറ്', 100],
    // Odia
    ['ପଚାଶ', 50], ['ଦୁଇ ଶହ', 200], ['ପାଞ୍ଚ ହଜାର', 5000], ['ଶହେ', 100], ['ହଜାରେ', 1000],
    ['ଏକ ହଜାର ପାଞ୍ଚ ଶହ', 1500], ['କୋଡ଼ିଏ', 20], ['୫୦', 50],
    // Forms checked against published number tables (see docs/VOICE_EVALUATION.md)
    ['ଦୁଇ ଶହେ', 200], ['ପାଞ୍ଚ ଶହେ', 500], ['ଏକାବନ', 51], ['ଉଣେଇଶି', 19], ['ପଚିଶି', 25], ['ଅନେଶୋତ', 99],
    ['ପଞ୍ଚସ୍ତରି', 75], ['ଏକ ହଜାର ଦୁଇ ଶହ ପଚାଶ', 1250],
    ['నూట ఒకటి', 101], ['తొంభై తొమ్మిది', 99], ['యాభై ఎనిమిది', 58], ['పద్నాలుగు', 14],
    ['இருபத்தி ஒன்று', 21], ['முப்பத்து ஆறு', 36], ['பதிமூன்று', 13], ['தொன்னூறு', 90], ['சுழியம் சுழியம்', null],
    ['ಇಪ್ಪತ್ತ್ ಒಂದು', 21], ['ಅರುವತ್ತು', 60], ['ತೊಂಬತ್ತೊಂಬತ್ತು', 99], ['ಮುನ್ನೂರು', 300],
    ['നാല്പത്തിയാറ്', 46], ['തൊണ്ണൂറ്റിമൂന്ന്', 93], ['ഇരുപത്തിഒന്ന്', 21], ['ഇരുപത്തിഅഞ്ചു', 25], ['എണ്പത്', 80],
    ['അന്പത്', 50], ['പത്തൊമ്പതു', 19],
    // Bengali nine is a number, not the word "no"
    ['নয়', 9],
    // Conflicting or incomplete numbers are refused, never guessed
    ['యాభై అరవై', null], ['ఐదు ఇరవై', null], ['ఇరవై 5', null], ['20 ఐదు', null], ['ఇరవై పది', null],
    ['ஐம்பது அறுபது', null], ['இருநூறு இருநூறு', null], ['ಐವತ್ತು ಅರವತ್ತು', null],
    ['അമ്പത് അറുപത്', null], ['ପଚାଶ ଷାଠିଏ', null], ['వందలు వందలు', null],
  ]) {
    assert.equal(amount(tokens(spoken)), value, spoken);
  }
});

test('joiner characters and legacy spellings from speech engines do not change the meaning', () => {
  assert.deepEqual(tokens('పొదు‌పు'), ['saving']);
  assert.deepEqual(tokens('నిర്‍ത്തൂ'.replace('నిర', 'നിര')), ['off']);
  assert.deepEqual(tokens('ಮೈಕ್‍ ಬಂದ್'), ['microphone', 'off']);
});

for (const tag of tags) {
  test(`${tag}: a whole meeting runs on the phrases shown in the guide`, () => {
    const { flow, ui, saved } = meeting(tag);
    const say = phase => ui.examples[phase].map(([text]) => text);
    const [deposit, loan, finish] = say('entries');
    const speech = languages[tag];

    // Savings and a repayment are read back first and saved only after "yes".
    const readback = flow.heard(deposit);
    assert.equal(flow.phase, 'confirm', `${tag} deposit`);
    assert.match(readback, /9400/);
    assert.match(readback, /1800/);
    assert.equal(saved().entries.length, 0);
    flow.heard(say('confirm')[0]);
    assert.deepEqual(saved().entries[0].values, { saving: 50, repayment: 200 });
    assert.equal(saved().entries[0].member, 'sunita');

    // The same amounts again are challenged, and "no" discards them.
    flow.heard(deposit);
    assert.equal(flow.phase, 'duplicate', `${tag} repeat`);
    flow.heard(say('duplicate')[1]);
    assert.equal(saved().entries.length, 1);
    flow.heard(deposit);
    flow.heard(say('duplicate')[0]);
    assert.equal(flow.phase, 'confirm', `${tag} repeat word`);
    flow.heard(say('confirm')[1]);
    assert.equal(saved().entries.length, 1);

    // A loan needs the leader's approval word. "Yes" alone does not save it.
    flow.heard(loan);
    assert.equal(flow.phase, 'approve', `${tag} loan`);
    assert.deepEqual(flow.pending.values, { loan: 5000 });
    assert.equal(flow.pending.member.id, 'geeta');
    flow.heard(say('confirm')[0]);
    assert.equal(saved().entries.length, 1);
    assert.equal(flow.phase, 'approve');
    flow.heard(say('approve')[0]);
    assert.equal(saved().entries.length, 2);
    assert.equal(saved().entries[1].approval, 'group-cue');

    // The correction phrase reverses the loan and keeps the record.
    flow.heard(ui.undo);
    assert.equal(saved().reversals.length, 1, `${tag} undo`);
    assert.equal(balances(saved()).geeta.loan, 0);

    // A large saving needs the extra "sure" word before the normal confirmation.
    flow.heard(`${flow.name({ id: 'rekha', name: 'रेखा' })} 1500 ${speech.labels.saving}`);
    assert.equal(flow.phase, 'sure', `${tag} large saving`);
    flow.heard(say('sure')[0]);
    assert.equal(flow.phase, 'confirm');
    flow.heard(say('sure')[1]);
    assert.equal(saved().entries.length, 2);

    // A missing amount is asked for, and the amount example answers it.
    flow.heard(`${flow.name({ id: 'poonam', name: 'पूनम' })} ${speech.labels.repayment}`);
    assert.equal(flow.phase, 'amount', `${tag} missing amount`);
    flow.heard(say('amount')[0]);
    assert.equal(flow.phase, 'confirm');
    assert.deepEqual(flow.pending.values, { repayment: 200 });
    flow.heard(say('confirm')[1]);

    // Help repeats the instruction without changing anything.
    flow.heard(tokensFor(tag, 'help'));
    assert.equal(flow.phase, 'entries');

    // Cash count: a shortfall is surfaced, a recount matches.
    flow.heard(finish);
    assert.equal(flow.phase, 'reconciling', `${tag} end command`);
    flow.heard('200');
    assert.equal(flow.phase, 'count-confirm');
    assert.match(flow.heard(say('count-confirm')[0]), /50/);
    assert.equal(flow.phase, 'mismatch');
    flow.heard('250');
    const receipt = flow.heard(say('count-confirm')[0]);
    assert.equal(saved().meeting.stage, 'closed');
    assert.equal(saved().meeting.cash.result, 'matched');
    assert.equal(receipt, speech.summary(saved().meeting.cash));

    // Home, the previous receipt, then a private balance.
    flow.heard(say('closed')[0]);
    assert.equal(flow.screen, 'home', `${tag} home command`);
    assert.equal(flow.heard(ui.previous[0]), receipt, `${tag} previous meeting`);
    flow.heard(say('closed')[0]);
    assert.equal(flow.heard(say('home')[1]), speech.private);
    assert.equal(flow.phase, 'private', `${tag} balance request`);
    const balance = flow.heard(say('private')[0]);
    assert.match(balance, /9400/);
    assert.match(balance, /1800/);
  });

  test(`${tag}: closing commands and the unverified path`, () => {
    const { flow, ui, saved } = meeting(tag);
    const say = phase => ui.examples[phase].map(([text]) => text);
    flow.heard(say('entries')[0]);
    flow.heard(say('confirm')[0]);
    flow.heard(say('entries')[2]);
    flow.heard('200');
    flow.heard(say('count-confirm')[0]);
    flow.heard(say('mismatch')[0]);
    assert.equal(saved().meeting.cash.result, 'discrepant', `${tag} difference command`);
    assert.equal(saved().meeting.cash.difference, -50);

    const second = meeting(tag);
    second.flow.heard(say('entries')[2]);
    second.flow.heard(say('reconciling')[0]);
    assert.equal(second.saved().meeting.cash.result, 'unverified', `${tag} without counting`);

    const third = meeting(tag);
    third.flow.heard(say('entries')[0]);
    third.flow.heard(tokensFor(tag, 'microphone', 'off'));
    assert.equal(third.flow.pauseRequested, true, `${tag} mic off`);
    assert.equal(third.flow.pending, null);
    assert.equal(third.saved().entries.length, 0);
  });
}

// Finds a phrase in the given language for canonical command words, e.g. "help".
function tokensFor(tag, ...keys) {
  const base = { 'hi-IN': { help: 'मदद', microphone: 'माइक', off: 'बंद' }, 'bn-IN': { help: 'সাহায্য', microphone: 'মাইক', off: 'বন্ধ' } };
  const pack = packs.find(item => item.tag === tag);
  return keys.map(key => pack ? pack.lexicon.aliases[key].split(' ')[0] : base[tag][key]).join(' ');
}

test('speech that cannot be trusted never becomes a proposal', () => {
  for (const [locale, heard] of [
    ['te-IN', 'సునీత పొదుపు యాభై అరవై'],          // two amounts
    ['te-IN', 'యాభై రూపాయలు పొదుపు'],              // no name
    ['te-IN', 'సునీత గీత యాభై పొదుపు'],            // two members
    ['ta-IN', 'சுனிதா ஐம்பது'],                     // no savings or repayment word
    ['ta-IN', 'சுனிதா சேமிப்பு தெரியாது'],          // unknown amount word
    ['kn-IN', 'ಸುನೀತಾ ಐವತ್ತು ಉಳಿತಾಯ ಐವತ್ತು ಉಳಿತಾಯ'], // repeated kind
    ['ml-IN', 'സുനിത അമ്പത് സമ്പാദ്യം അയ്യായിരം വായ്പ'], // deposit mixed with a loan
    ['or-IN', 'ସୁନୀତା -50 ସଞ୍ଚୟ'],                  // negative amount
    ['or-IN', 'ସୁନୀତା କିଛି ସଞ୍ଚୟ'],                 // "some" is not an amount
    ['hi-IN', 'x'.repeat(301)],                     // over-long input
  ]) {
    const { flow, saved } = meeting(locale);
    flow.heard(heard);
    assert.ok(!['confirm', 'approve', 'sure', 'duplicate'].includes(flow.phase), `${locale}: ${heard} → ${flow.phase}`);
    for (const word of ['అవును', 'ஆம்', 'ಹೌದು', 'അതെ', 'ହଁ', 'हाँ']) flow.heard(word);
    assert.equal(saved().entries.length, 0, heard);
  }
});

test('low recognition confidence is refused in every language', () => {
  for (const tag of tags) {
    const { flow, ui, saved } = meeting(tag);
    flow.heard(ui.examples.entries[0][0], 0.2);
    assert.equal(flow.phase, 'entries');
    flow.heard(ui.examples.entries[0][0], 0.9);
    assert.equal(flow.phase, 'confirm');
    flow.heard(ui.examples.confirm[0][0], 0.3);
    assert.equal(saved().entries.length, 0);
  }
});

test('languages can be mixed and switched without losing or inventing entries', () => {
  const { flow, saved } = meeting('te-IN');
  // A Telugu meeting still understands a Hindi or English money word.
  flow.heard('సునీత 50 saving');
  assert.equal(flow.phase, 'confirm');
  // Switching language drops the unconfirmed proposal.
  flow.setLanguage('ta-IN');
  assert.equal(flow.pending, null);
  flow.heard('ஆம்');
  assert.equal(saved().entries.length, 0);
  flow.heard('சுனிதா 50 சேமிப்பு');
  assert.match(flow.heard('ஆம்'), /சுனிதா/);
  assert.equal(saved().entries.length, 1);
  flow.setLanguage('or-IN');
  assert.equal(balances(saved()).sunita.saving, 9400);
});
