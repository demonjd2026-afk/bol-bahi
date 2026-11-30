import { getLanguage, languages } from './languages.mjs';
import { amount, clean, distance, kinds, paymentParts, plain, tokens } from './words.mjs';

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
export const memberName = (member, language) => language.names[member.id] ?? member.name;
// Every spelling a member can be addressed by, in any supported language, including
// forms such as Telugu "గీతకు" (to Geeta) where the case ending is attached to the name.
const aliasCache = new Map(members.map(member => [member.id, [...new Set([
  ...member.aliases,
  ...Object.values(languages).flatMap(language =>
    [memberName(member, language), ...(language.nameForms?.[member.id] ?? [])]),
].map(plain))]]));
const memberAliases = member => aliasCache.get(member.id);

// randomUUID exists only on HTTPS or localhost. getRandomValues works on any address,
// so a meeting can still start when the app is opened over plain HTTP.
export function meetingId() {
  const crypto = globalThis.crypto;
  if (crypto?.randomUUID) return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

export const emptyLedger = () => ({ entries: [], reversals: [], meeting: null, pastMeetings: [] });

// Earlier ledgers did not store transaction IDs. Their append positions are stable.
export const entryId = (entry, index) => entry.id ?? `legacy-${index}`;

export function activeEntries(data) {
  const reversed = new Set((data.reversals ?? []).map(event => event.entry));
  return data.entries.filter((entry, index) => !reversed.has(entryId(entry, index)));
}

export function balances(data) {
  const result = Object.fromEntries(members.map(member => [member.id, { ...member, excess: 0 }]));
  for (const entry of activeEntries(data)) {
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
  ? activeEntries(data).filter(entry => entry.meeting === data.meeting.id).reduce((sum, entry) => sum + entryTotal(entry), 0)
  : 0;

export const meetingLoans = data => activeEntries(data).reduce((sum, entry) =>
  sum + (entry.meeting === data.meeting?.id ? entry.values.loan ?? 0 : 0), 0);

function findMember(words) {
  const exact = words.flatMap((word, index) => members
    .filter(member => memberAliases(member).includes(word))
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
    score: Math.min(...memberAliases(member).map(alias => distance(alias, name))),
  })).sort((left, right) => left.score - right.score);
  return {
    choices: choices[0].score <= 3 ? choices.slice(0, 2).map(choice => choice.member) : [],
    rest: words.filter((_, index) => index !== nameIndex),
  };
}

function amountsSpoken(values, language) {
  return kinds.filter(kind => values[kind] != null)
    .map(kind => `${language.labels[kind]} ${language.money(values[kind])}`).join(', ');
}

export class LedgerFlow {
  constructor(data, { save, now = () => new Date(), id = meetingId, locale }) {
    this.data = data;
    this.save = save;
    this.now = now;
    this.id = id;
    this.screen = 'home';
    this.pending = null;
    this.failures = 0;
    this.language = getLanguage(locale);
    this.pauseRequested = false;
    this.prompt = this.language.welcome;
  }

  get phase() {
    if (this.screen === 'home') return this.pending?.step ?? 'home';
    if (this.data.meeting?.stage === 'attendance') return 'attendance';
    return this.pending?.step ?? this.data.meeting?.stage ?? 'entries';
  }

  setLanguage(locale) {
    this.language = getLanguage(locale);
    return this.interrupt();
  }

  name(member) {
    return memberName(member, this.language);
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
      ? this.language.resume : this.language.welcome);
  }

  interrupt() {
    this.pending = null;
    this.failures = 0;
    if (this.screen === 'home') return this.home();
    if (this.phase === 'attendance') return this.callName();
    if (this.phase === 'reconciling') return this.say(this.countQuestion());
    if (this.phase === 'entries') return this.say(this.language.ready);
    return this.receipt();
  }

  start() {
    if (!this.data.meeting || this.data.meeting.stage === 'closed') {
      const pastMeetings = [...(this.data.pastMeetings ?? [])];
      if (this.data.meeting) pastMeetings.push(this.data.meeting);
      this.store({ ...this.data, pastMeetings, meeting: { id: this.id(), stage: 'attendance', attendance: {} } });
    }
    this.screen = 'meeting';
    this.pending = null;
    this.failures = 0;
    return this.interrupt();
  }

  get attendanceMember() {
    return members.find(member => !Object.hasOwn(this.data.meeting?.attendance ?? {}, member.id));
  }

  callName() {
    return this.say(this.language.rollCall(this.name(this.attendanceMember)));
  }

  attendance(present) {
    if (this.phase !== 'attendance') return null;
    const meeting = this.data.meeting;
    const attendance = { ...meeting.attendance, [this.attendanceMember.id]: present };
    const last = Object.keys(attendance).length === members.length;
    this.store({ ...this.data, meeting: { ...meeting, attendance, stage: last ? 'entries' : 'attendance' } });
    return last ? this.say(this.language.ready) : this.callName();
  }

  fail(message = this.language.noise) {
    if (this.phase === 'attendance' || this.phase === 'closed') return null;
    if (this.screen === 'home' && !this.pending) return this.say(message);
    this.failures++;
    if (this.failures >= 2) {
      this.pending = null;
      this.failures = 0;
      if (this.phase === 'reconciling') return this.say(`${this.language.skip} ${this.countQuestion()}`);
      return this.say(this.screen === 'meeting' ? `${this.language.skip} ${this.language.ready}` : this.language.skip);
    }
    return this.say(this.pending?.question ? `${message} ${this.pending.question}` : message);
  }

  heard(text, confidence) {
    this.pauseRequested = false;
    const words = text.length <= 300 ? clean(tokens(text)) : [];
    const inMeeting = this.screen === 'meeting' && this.phase !== 'closed';
    const includes = (...parts) => parts.every(word => words.includes(word));
    const only = (...parts) => words.length === 1 && parts.includes(words[0]);
    if (!words.length || (confidence != null && (!Number.isFinite(confidence) || confidence < 0.45))) return this.fail();
    if (words.length === 2 && includes('home', 'go')) return this.home();
    if (words.length === 2 && includes('microphone') && (includes('off') || includes('end'))) {
      this.interrupt();
      this.pauseRequested = true;
      return this.say(this.language.paused);
    }
    if (only('help')) {
      if (this.phase === 'home') return this.home();
      const question = this.phase === 'entries' ? this.language.ready : this.prompt;
      return this.say(this.pending?.question ?? question);
    }
    if (inMeeting && words.length === 2 && includes('meeting', 'end')) return this.beginCount();
    if (this.phase === 'attendance') {
      const member = this.attendanceMember;
      return words.includes('present') && words.every(word => word === 'present' || memberAliases(member).includes(word))
        ? this.attendance(true) : null;
    }
    if (this.phase === 'closed') return null;
    if (inMeeting && words.length === 2 && includes('last', 'wrong')) return this.undo();
    if (this.data.meeting?.stage === 'reconciling' && inMeeting) return this.reconcile(words);
    if (this.phase === 'private') {
      if (only('private')) return this.lookup(this.pending.member);
      if (only('no')) return this.home();
      return this.fail();
    }
    if (this.phase === 'name') return this.resolveName(words);
    if (this.phase === 'amount') {
      const value = amount(words.filter((word, index) =>
        word !== this.pending.kind || (index !== 0 && index !== words.length - 1)));
      if (value === null) return this.fail(this.language.needAmount);
      return this.review(this.pending.member, { ...this.pending.values, [this.pending.kind]: value });
    }
    if (['confirm', 'approve', 'sure', 'duplicate'].includes(this.phase)) {
      if (only('no', 'wrong') || (words.length === 2 && includes('no', 'wrong'))) {
        this.pending = null;
        return this.fail(this.language.retry);
      }
      if (this.phase === 'sure' && only('sure', 'yes')) {
        return this.askConfirmation(this.pending.member, this.pending.values);
      }
      if (this.phase === 'duplicate' && only('repeat')) {
        return this.review(this.pending.member, this.pending.values, true);
      }
      if ((this.phase === 'confirm' && only('yes')) || (this.phase === 'approve' && only('approve'))) {
        return this.record();
      }
      return this.fail();
    }
    if (this.phase === 'home') {
      if (words.length === 2 && includes('meeting', 'start')) return this.start();
      if (words.length === 2 && includes('meeting', 'last') && this.data.meeting?.stage === 'closed') {
        this.screen = 'meeting';
        return this.receipt();
      }
      if (includes('account') && (includes('tell') || includes('my'))) {
        return this.identify(words.filter(word => !['my', 'account', 'tell'].includes(word)), 'lookup');
      }
      return this.fail(this.language.welcome);
    }
    if (only('yes', 'approve', 'sure', 'repeat')) return this.say(this.language.ready);
    if (!words.some(word => kinds.includes(word))) return this.fail();
    return this.identify(words, 'entry');
  }

  // True when a meeting entry was heard clearly enough to try, but the rules cannot read it:
  // no payment word, no recognisable member, or amounts they cannot place. Commands, replies
  // to a question and low-confidence speech never qualify.
  needsHelp(text, confidence) {
    if (this.screen !== 'meeting' || this.phase !== 'entries' || this.pending) return false;
    if (confidence != null && (!Number.isFinite(confidence) || confidence < 0.45)) return false;
    const words = text.length <= 300 ? clean(tokens(text)) : [];
    if (words.length < 3) return false;
    if (!words.some(word => kinds.includes(word))) return true;
    const match = findMember(words);
    if (!match.member) return !match.choices.length;
    const values = paymentParts(match.rest);
    return !values || Object.values(values).filter(value => value === null).length > 1;
  }

  identify(words, action) {
    const match = findMember(words);
    if (match.member) return this.withName(match.member, match.rest, action);
    const question = match.choices.length
      ? this.language.options(match.choices.map(member => this.name(member)))
      : this.language.needName;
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
      this.failures = 0;
      const question = this.language.private;
      this.pending = { step: 'private', member, question };
      return this.say(question);
    }
    const values = paymentParts(rest);
    if (!values) {
      this.pending = null;
      return this.fail(this.language.needEntry);
    }
    const missing = Object.keys(values).filter(kind => values[kind] === null);
    if (missing.length > 1) {
      this.pending = null;
      return this.fail(this.language.unclearEntry);
    }
    if (missing.length) {
      const question = this.language.needAmount;
      this.pending = { step: 'amount', member, values, kind: missing[0], question };
      return this.say(question);
    }
    return this.review(member, values);
  }

  lookup(member) {
    const current = balances(this.data)[member.id];
    this.pending = null;
    this.failures = 0;
    const next = Math.min(current.loan, member.installment);
    return this.say(this.language.balance(this.name(member), current.saving, current.loan, next));
  }

  review(member, values, repeat = false) {
    if (!repeat && activeEntries(this.data).some(entry =>
      entry.meeting === this.data.meeting.id && entry.member === member.id &&
      kinds.every(kind => entry.values[kind] === values[kind]))) {
      const question = this.language.duplicate(this.name(member), amountsSpoken(values, this.language));
      this.pending = { step: 'duplicate', member, values, question };
      return this.say(question);
    }
    const current = balances(this.data)[member.id];
    if (values.saving > 1000 || values.repayment > current.loan) {
      const question = this.language.anomaly(this.name(member), amountsSpoken(values, this.language),
        values.saving > 1000, Math.max(0, (values.repayment ?? 0) - current.loan));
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
      ? this.language.approve(this.name(member), values.loan)
      : this.language.confirm(this.name(member), amountsSpoken(values, this.language), saving, loan);
    this.pending = { step: values.loan ? 'approve' : 'confirm', member, values, question };
    return this.say(question);
  }

  record() {
    const { member, values } = this.pending;
    const at = this.now();
    const entry = {
      id: `${this.data.meeting.id}/${this.data.entries.length}`,
      member: member.id, values, meeting: this.data.meeting.id, day: localDate(at), at: at.toISOString(),
      approval: values.loan ? 'group-cue' : 'confirmation',
    };
    this.store({ ...this.data, entries: [...this.data.entries, entry] });
    this.pending = null;
    this.failures = 0;
    return this.say(this.language.saved(this.name(member)));
  }

  undo() {
    const entry = activeEntries(this.data).findLast(item => item.meeting === this.data.meeting.id);
    if (!entry) return this.say(this.language.noUndo);
    const reversal = { entry: entryId(entry, this.data.entries.indexOf(entry)), at: this.now().toISOString() };
    this.store({
      ...this.data, reversals: [...(this.data.reversals ?? []), reversal],
      meeting: { ...this.data.meeting, stage: 'entries' },
    });
    this.pending = null;
    this.failures = 0;
    const member = members.find(member => member.id === entry.member);
    return this.say(`${this.language.undo(this.name(member), amountsSpoken(entry.values, this.language))} ${this.language.ready}`);
  }

  countQuestion() {
    return this.language.cashQuestion(meetingTotal(this.data), meetingLoans(this.data));
  }

  beginCount() {
    if (this.data.meeting.stage !== 'reconciling') {
      this.store({ ...this.data, meeting: { ...this.data.meeting, stage: 'reconciling' } });
    }
    return this.interrupt();
  }

  reconcile(words) {
    const phrase = words.join(' ');
    if (phrase === 'without count' || (this.language.tag === 'bn-IN' && phrase === 'no count')) {
      return this.close(null);
    }
    if (phrase === 'repeat' || phrase === 'no' || phrase === 'wrong') return this.interrupt();
    if (this.phase === 'count-confirm' && phrase === 'yes') {
      const actual = this.pending.actual;
      const difference = actual - meetingTotal(this.data);
      if (difference === 0) return this.close(actual);
      const question = this.language.cashMismatch(difference);
      this.pending = { step: 'mismatch', actual, question };
      this.failures = 0;
      return this.say(question);
    }
    if (this.phase === 'mismatch' && phrase === 'difference note') return this.close(this.pending.actual);
    if (this.phase === 'count-confirm') return this.fail();
    const actual = amount(words.filter((word, index) =>
      word !== 'count' || (index !== 0 && index !== words.length - 1)), { allowZero: true });
    if (actual === null) return this.fail(this.language.cashRetry);
    const question = this.language.cashConfirm(actual);
    this.pending = { step: 'count-confirm', actual, question };
    return this.say(question);
  }

  close(actual) {
    const expected = meetingTotal(this.data);
    const difference = actual === null ? null : actual - expected;
    const result = difference === null ? 'unverified' : difference === 0 ? 'matched' : 'discrepant';
    const cash = { expected, actual, difference, result, loans: meetingLoans(this.data) };
    this.store({ ...this.data, meeting: { ...this.data.meeting, stage: 'closed', cash, closedAt: this.now().toISOString() } });
    this.pending = null;
    this.failures = 0;
    return this.receipt();
  }

  receipt() {
    const cash = this.data.meeting.cash;
    return this.say(cash ? this.language.summary(cash) : this.language.archived);
  }
}
