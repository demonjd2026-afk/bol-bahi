import assert from 'node:assert/strict';
import { test } from 'node:test';
import { activeEntries, balances, emptyLedger, LedgerFlow, meetingLoans, meetingTotal } from '../src/ledger.mjs';
import { amount, tokens } from '../src/words.mjs';

function session(data = emptyLedger()) {
  let saved = data;
  const flow = new LedgerFlow(data, {
    save: updated => { saved = structuredClone(updated); },
    id: () => 'demo-meeting',
  });
  return { flow, saved: () => saved };
}

function meeting() {
  const demo = session();
  assert.match(demo.flow.heard('मीटिंग शुरू'), /सुनीता/);
  assert.match(demo.flow.heard('हाज़िर'), /सविता/);
  demo.flow.attendance(false);
  for (const name of ['Geeta', 'Rekha', 'Poonam']) demo.flow.heard(`${name} haazir`);
  assert.equal(demo.flow.phase, 'entries');
  assert.equal(demo.saved().meeting.attendance.savita, false);
  return demo;
}

test('parses Hindi amounts and rejects incomplete or conflicting numbers', () => {
  for (const [spoken, value] of [
    ['pachaas', 50], ['दो सौ', 200], ['dedh hazaar', 1500], ['ढाई सौ', 250],
    ['९,४००', 9400], ['पाँच हज़ार तीन सौ बीस', 5320], ['इक्यानवे', 91],
    ['50 80', null], ['-50', null], ['− ५०', null], ['1,2', null], ['१,२०,०००', 120000],
    ['two sau', null], ['dedh', null],
  ]) {
    assert.equal(amount(tokens(spoken)), value, spoken);
  }
});

test('a confirmed payment updates both balances and survives a new session', () => {
  const { flow, saved } = meeting();
  const prompt = flow.heard('Sunita, pachaas rupaye bachat, do sau installment');
  assert.match(prompt, /कुल बचत 9400.*कर्ज़ बाकी 1800/);
  assert.equal(saved().entries.length, 0);
  flow.heard('haan');
  assert.equal(meetingTotal(saved()), 250);
  const fresh = session(saved()).flow;
  const promptBeforeConsent = fresh.heard('मेरा हिसाब बताओ सुनीता');
  assert.match(promptBeforeConsent, /ईयरफ़ोन/);
  assert.doesNotMatch(promptBeforeConsent, /9400|1800/);
  assert.match(fresh.heard('मैं अकेली हूँ'), /9400.*1800.*अगली किस्त 200/);
});

test('rejects a proposal and clears it after two failed attempts', () => {
  const { flow, saved } = meeting();
  flow.heard('सुनीता पचास रुपये जमा');
  assert.match(flow.heard('नहीं'), /फिर से बोलिए/);
  flow.heard('Sunita 50 saving');
  assert.match(flow.heard('haan', 0.25), /बाद में लिखेंगे/);
  assert.equal(flow.phase, 'entries');
  assert.equal(saved().entries.length, 0);
});

test('clarifies the name and only the missing amount before offering confirmation', () => {
  const { flow, saved } = meeting();
  assert.match(flow.heard('Sunta bachat unclear kist do sau'), /सुनीता या सविता/);
  assert.match(flow.heard('Sunita'), /कितना रुपया/);
  assert.match(flow.heard('पचास'), /बचत 50.*किस्त 200/);
  assert.equal(saved().entries.length, 0);
  flow.heard('हाँ');
  assert.equal(meetingTotal(saved()), 250);
  assert.match(flow.heard('Sunita bachat 50 kist'), /नाम और रकम फिर से बोलिए/);
});

test('unusual amounts need an extra confirmation and never make debt negative', () => {
  const { flow, saved } = meeting();
  assert.match(flow.heard('Sunita dedh hazaar bachat, do hazaar pachas wapas'), /50 रुपये अलग.*पक्का/);
  assert.match(flow.heard('pakka'), /सही है/);
  assert.equal(saved().entries.length, 0);
  flow.heard('haan');
  const sunita = balances(saved()).sunita;
  assert.equal(sunita.loan, 0);
  assert.equal(sunita.excess, 50);
  assert.equal(meetingTotal(saved()), 3550);
});

test('loan approval and undo leave the deposit total unchanged', () => {
  const { flow, saved } = meeting();
  assert.match(flow.heard('Geeta ko paanch hazaar karz'), /5000 रुपये कर्ज़.*मंज़ूर/);
  flow.heard('haan');
  assert.equal(saved().entries.length, 0);
  flow.heard('मंज़ूर');
  assert.equal(balances(saved()).geeta.loan, 5000);
  assert.equal(meetingLoans(saved()), 5000);
  assert.equal(meetingTotal(saved()), 0);
  assert.match(flow.heard('पिछला गलत है'), /गीता.*कर्ज़ 5000/);
  assert.equal(balances(saved()).geeta.loan, 0);
  assert.equal(saved().entries.length, 1);
  assert.deepEqual(activeEntries(saved()), []);
  assert.equal(saved().reversals[0].entry, saved().entries[0].id);
  assert.equal(meetingLoans(saved()), 0);
  assert.match(flow.heard('Meeting khatam'), /0 रुपये जमा हुए/);
  flow.heard('शून्य रुपये गिने');
  flow.heard('हाँ');
  assert.equal(saved().meeting.stage, 'closed');
  assert.equal(saved().meeting.cash.result, 'matched');
});

test('repeat approvals are scoped and a legitimate duplicate needs two distinct replies', () => {
  const { flow, saved } = meeting();
  const payment = 'Sunita, 50 savings';
  flow.heard(payment);
  flow.heard('haan');
  flow.heard('haan');
  assert.match(flow.heard(payment), /पहले दर्ज/);
  flow.heard('haan');
  assert.equal(saved().entries.length, 1);
  assert.match(flow.heard('dobara'), /सही है/);
  assert.equal(saved().entries.length, 1);
  flow.heard('haan');
  assert.equal(meetingTotal(saved()), 100);
});

test('count first flags a shortfall and a recount can close with a match', () => {
  const { flow, saved } = meeting();
  flow.heard('Sunita 50 saving 200 installment');
  flow.heard('haan');
  assert.match(flow.heard('मीटिंग ख़त्म'), /250 रुपये जमा/);
  flow.heard('200 रुपये गिने');
  assert.match(flow.heard('हाँ'), /50 रुपये कम/);
  assert.equal(saved().meeting.stage, 'reconciling');
  flow.heard('250');
  assert.match(flow.heard('हाँ'), /गिनती हिसाब से मिली/);
  assert.deepEqual(saved().meeting.cash, { expected: 250, actual: 250, difference: 0, result: 'matched', loans: 0 });
  assert.match(session(saved()).flow.heard('पिछली बैठक'), /250.*गिनती हिसाब से मिली/);
});

test('reconciliation can explicitly preserve a difference or an unverified count', () => {
  const short = meeting();
  short.flow.heard('Meeting khatam');
  short.flow.heard('20');
  short.flow.heard('Haan');
  short.flow.heard('फ़र्क दर्ज करो');
  assert.equal(short.saved().meeting.cash.result, 'discrepant');
  assert.equal(short.saved().meeting.cash.difference, 20);
  const skipped = meeting();
  skipped.flow.heard('Meeting khatam');
  skipped.flow.heard('बिना गिने');
  assert.equal(skipped.saved().meeting.cash.result, 'unverified');
  assert.equal(skipped.saved().meeting.cash.actual, null);
});

test('interruption and refresh discard pending money and cash confirmations', () => {
  const { flow, saved } = meeting();
  flow.heard('Sunita 50 jama');
  flow.interrupt();
  flow.heard('haan');
  assert.equal(meetingTotal(saved()), 0);
  flow.heard('Meeting khatam');
  flow.heard('50');
  const fresh = session(saved()).flow;
  fresh.heard('Meeting shuru');
  assert.equal(fresh.phase, 'reconciling');
  fresh.heard('haan');
  assert.equal(fresh.data.meeting.cash, undefined);
});
