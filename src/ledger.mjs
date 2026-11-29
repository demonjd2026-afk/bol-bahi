import { amount, clean, distance, kinds, paymentParts, tokens } from './words.mjs';

export const members = [
  { id: 'sunita', name: 'सुनीता', label: 'Sunita', aliases: ['sunita', 'suneeta', 'सुनीता', 'सुनिता'], saving: 9350, loan: 2000, installment: 200 },
  { id: 'savita', name: 'सविता', label: 'Savita', aliases: ['savita', 'saveeta', 'सविता'], saving: 7800, loan: 1200, installment: 150 },
  { id: 'geeta', name: 'गीता', label: 'Geeta', aliases: ['geeta', 'gita', 'गीता'], saving: 5600, loan: 0, installment: 250 },
  { id: 'rekha', name: 'रेखा', label: 'Rekha', aliases: ['rekha', 'रेखा'], saving: 8400, loan: 3500, installment: 300 },
  { id: 'poonam', name: 'पूनम', label: 'Poonam', aliases: ['poonam', 'punam', 'पूनम', 'पुनम'], saving: 6150, loan: 800, installment: 100 },
];

const currency = new Intl.NumberFormat('en-IN');
export const formatAmount = value => currency.format(value);
export const localDate = (now = new Date()) =>
  [now.getFullYear(), now.getMonth() + 1, now.getDate()].join('-');
const welcome = 'नमस्ते। बैठक के लिए कहिए, मीटिंग शुरू। अपना हिसाब सुनने के लिए, नाम के साथ कहिए, मेरा हिसाब बताओ।';
const ready = 'अब अपना नाम और पैसा बोलिए।';
const noise = 'आवाज़ साफ़ नहीं आई। एक एक करके बोलिए।';
const skip = 'कोई बात नहीं, बाद में लिखेंगे।';
const retry = 'ठीक है, फिर से बोलिए।';
const needAmount = 'कितना रुपया?';
const valueLabels = { saving: 'बचत', repayment: 'किस्त', loan: 'कर्ज़' };

export const emptyLedger = () => ({ entries: [], meeting: null });

export function balances(data) {
  const result = Object.fromEntries(members.map(member => [member.id, { ...member, excess: 0 }]));
  for (const entry of data.entries) {
    const member = result[entry.member];
    member.saving += entry.values.saving ?? 0;
    member.loan += entry.values.loan ?? 0;
    const repayment = entry.values.repayment ?? 0;
    member.excess += Math.max(0, repayment - member.loan);
    member.loan = Math.max(0, member.loan - repayment);
  }
  return result;
}

const entryTotal = entry => (entry.values.saving ?? 0) + (entry.values.repayment ?? 0);
export const meetingTotal = data => data.meeting
  ? data.entries.filter(entry => entry.meeting === data.meeting.id).reduce((sum, entry) => sum + entryTotal(entry), 0)
  : 0;

function findMember(words) {
  const exact = words.flatMap((word, index) => members
    .filter(member => member.aliases.includes(word))
    .map(member => ({ member, index })));
  if (exact.length === 1) {
    return { member: exact[0].member, rest: words.filter((_, index) => index !== exact[0].index) };
  }
  if (exact.length > 1) {
    return { choices: [...new Set(exact.map(match => match.member))].slice(0, 2), rest: [] };
  }

  const nameIndex = [0, words.length - 1].find(index => {
    const word = words[index];
    return word && !kinds.includes(word) && amount([word]) === null && /^[\p{L}\p{M}]+$/u.test(word);
  });
  if (nameIndex === undefined) return { choices: [], rest: words };
  const name = words[nameIndex];
  const choices = members.map(member => ({
    member,
    score: Math.min(...member.aliases.map(alias => distance(alias, name))),
  })).sort((left, right) => left.score - right.score);
  return {
    choices: choices[0].score <= 3 ? choices.slice(0, 2).map(choice => choice.member) : [],
    rest: words.filter((_, index) => index !== nameIndex),
  };
}

function amountsSpoken(values) {
  return kinds.filter(kind => values[kind] != null)
    .map(kind => `${valueLabels[kind]} ${values[kind]} रुपये`).join(', ');
}

export class LedgerFlow {
  constructor(data, { save, now = () => new Date(), id = () => globalThis.crypto.randomUUID() }) {
    this.data = data;
    this.save = save;
    this.now = now;
    this.id = id;
    this.screen = 'home';
    this.pending = null;
    this.failures = 0;
    this.prompt = welcome;
  }

  get phase() {
    if (this.screen === 'home') return this.pending?.step ?? 'home';
    if (this.data.meeting?.stage === 'attendance') return 'attendance';
    return this.pending?.step ?? this.data.meeting?.stage ?? 'entries';
  }

  say(prompt) {
    this.prompt = prompt;
    return prompt;
  }

  store(data) {
    // Change the visible ledger only after the browser accepts the write.
    this.save(data);
    this.data = data;
  }

  home() {
    this.screen = 'home';
    this.pending = null;
    this.failures = 0;
    return this.say(this.data.meeting && this.data.meeting.stage !== 'closed'
      ? 'बैठक चल रही है। जारी रखने के लिए कहिए, मीटिंग शुरू।' : welcome);
  }

  start() {
    if (!this.data.meeting || this.data.meeting.stage === 'closed') {
      this.store({ ...this.data, meeting: { id: this.id(), stage: 'attendance', attendance: {} } });
    }
    this.screen = 'meeting';
    this.pending = null;
    this.failures = 0;
    return this.phase === 'attendance' ? this.callName() : this.say(ready);
  }

  get attendanceMember() {
    return members.find(member => !Object.hasOwn(this.data.meeting?.attendance ?? {}, member.id));
  }

  callName() {
    return this.say(`${this.attendanceMember.name} दीदी, हाज़िर हैं?`);
  }

  attendance(present) {
    if (this.phase !== 'attendance') return null;
    const meeting = this.data.meeting;
    const attendance = { ...meeting.attendance, [this.attendanceMember.id]: present };
    const last = Object.keys(attendance).length === members.length;
    this.store({ ...this.data, meeting: { ...meeting, attendance, stage: last ? 'entries' : 'attendance' } });
    return last ? this.say(ready) : this.callName();
  }

  fail(message = noise) {
    if (this.phase === 'attendance' || this.phase === 'closed') return null;
    if (this.screen === 'home' && !this.pending) return this.say(message);
    this.failures++;
    if (this.failures >= 2) {
      this.pending = null;
      this.failures = 0;
      return this.say(this.screen === 'meeting' ? `${skip} ${ready}` : skip);
    }
    return this.say(this.pending?.question ? `${message} ${this.pending.question}` : message);
  }

  heard(text, confidence) {
    const words = clean(tokens(text));
    const inMeeting = this.screen === 'meeting' && this.phase !== 'closed';
    const includes = (...parts) => parts.every(word => words.includes(word));
    const only = (...parts) => words.length === 1 && parts.includes(words[0]);
    if (!words.length || (confidence != null && confidence < 0.45)) return this.fail();
    if (inMeeting && words.length === 2 && includes('meeting', 'end')) return this.close();
    if (this.phase === 'attendance') {
      const member = this.attendanceMember;
      return words.includes('present') && words.every(word => word === 'present' || member.aliases.includes(word))
        ? this.attendance(true) : null;
    }
    if (this.phase === 'closed') return null;
    if (inMeeting && words.length === 2 && includes('last', 'wrong')) return this.undo();
    if (this.phase === 'name') return this.resolveName(words);
    if (this.phase === 'amount') {
      const value = amount(words.filter(word => word !== this.pending.kind));
      if (value === null) return this.fail(needAmount);
      return this.review(this.pending.member, { ...this.pending.values, [this.pending.kind]: value });
    }
    if (['confirm', 'approve', 'sure'].includes(this.phase)) {
      if (only('no', 'wrong') || (words.length === 2 && includes('no', 'wrong'))) {
        this.pending = null;
        return this.fail(retry);
      }
      if (this.phase === 'sure' && only('sure', 'yes')) {
        return this.askConfirmation(this.pending.member, this.pending.values);
      }
      if ((this.phase === 'confirm' && only('yes')) || (this.phase === 'approve' && only('approve'))) {
        return this.record();
      }
      return this.fail();
    }
    if (this.phase === 'home') {
      if (words.length === 2 && includes('meeting', 'start')) return this.start();
      if (includes('account') && (includes('tell') || includes('my'))) {
        return this.identify(words.filter(word => !['my', 'account', 'tell'].includes(word)), 'lookup');
      }
      return this.fail('कहिए, मीटिंग शुरू। या अपना नाम और कहिए, मेरा हिसाब बताओ।');
    }
    if (!words.some(word => kinds.includes(word))) return this.fail();
    return this.identify(words, 'entry');
  }

  identify(words, action) {
    const match = findMember(words);
    if (match.member) return this.withName(match.member, match.rest, action);
    const question = match.choices.length
      ? `${match.choices.map(member => member.name).join(' या ')}?`
      : 'नाम फिर से बोलिए।';
    this.pending = { step: 'name', ...match, action, question };
    return this.say(question);
  }

  resolveName(words) {
    const pending = this.pending;
    const match = findMember(words);
    if (!match.member || match.rest.length) return this.fail();
    if (pending.choices.length && !pending.choices.includes(match.member)) return this.fail();
    return this.withName(match.member, pending.rest, pending.action);
  }

  withName(member, rest, action) {
    if (action === 'lookup') {
      if (rest.length) return this.fail();
      const current = balances(this.data)[member.id];
      this.pending = null;
      this.failures = 0;
      const next = current.loan ? `अगली किस्त ${Math.min(current.loan, member.installment)} रुपये।` : 'अगली किस्त नहीं है।';
      return this.say(`${member.name} दीदी, कुल बचत ${current.saving} रुपये। कर्ज़ बाकी ${current.loan} रुपये। ${next}`);
    }
    const values = paymentParts(rest);
    if (!values) {
      this.pending = null;
      return this.fail('नाम और रकम फिर से बोलिए।');
    }
    const missing = Object.keys(values).filter(kind => values[kind] === null);
    if (missing.length > 1) {
      this.pending = null;
      return this.fail('रकम साफ़ नहीं आई। नाम और रकम फिर से बोलिए।');
    }
    if (missing.length) {
      this.pending = { step: 'amount', member, values, kind: missing[0] };
      return this.say(needAmount);
    }
    return this.review(member, values);
  }

  review(member, values) {
    const current = balances(this.data)[member.id];
    if (values.saving > 1000 || values.repayment > current.loan) {
      const reason = values.saving > 1000 ? 'बचत एक हज़ार से ज़्यादा है।' : '';
      const over = values.repayment > current.loan
        ? `किस्त कर्ज़ से ज़्यादा है। ${values.repayment - current.loan} रुपये अलग दर्ज होंगे।` : '';
      const question = `${member.name} दीदी, ${amountsSpoken(values)}। ${reason} ${over} पक्का?`.replace(/ +/g, ' ');
      this.pending = { step: 'sure', member, values, question };
      return this.say(question);
    }
    return this.askConfirmation(member, values);
  }

  askConfirmation(member, values) {
    const current = balances(this.data)[member.id];
    const saving = current.saving + (values.saving ?? 0);
    const loan = Math.max(0, current.loan - (values.repayment ?? 0));
    const question = values.loan
      ? `${member.name} दीदी को ${values.loan} रुपये कर्ज़। सब मंज़ूर?`
      : `${member.name} दीदी, ${amountsSpoken(values)} जमा। कुल बचत ${saving} रुपये। कर्ज़ बाकी ${loan} रुपये। सही है?`;
    this.pending = { step: values.loan ? 'approve' : 'confirm', member, values, question };
    return this.say(question);
  }

  record() {
    const { member, values } = this.pending;
    const entry = { member: member.id, values, meeting: this.data.meeting.id, day: localDate(this.now()) };
    this.store({ ...this.data, entries: [...this.data.entries, entry] });
    this.pending = null;
    this.failures = 0;
    return this.say(`${member.name} दीदी का हिसाब लिख लिया। अगली दीदी, बोलिए।`);
  }

  undo() {
    const entry = this.data.entries.at(-1);
    if (entry?.meeting !== this.data.meeting.id) return this.say('इस बैठक में हटाने के लिए कोई हिसाब नहीं है।');
    this.store({ ...this.data, entries: this.data.entries.slice(0, -1) });
    this.pending = null;
    this.failures = 0;
    const member = members.find(member => member.id === entry.member);
    return this.say(`${member.name} दीदी का पिछला हिसाब हटाया। ${amountsSpoken(entry.values)}। ${ready}`);
  }

  close() {
    const total = meetingTotal(this.data);
    this.store({ ...this.data, meeting: { ...this.data.meeting, stage: 'closed' } });
    this.pending = null;
    this.failures = 0;
    return this.say(`आज कुल ${total} रुपये जमा हुए। पैसा गिन के मिलाइए।`);
  }
}
