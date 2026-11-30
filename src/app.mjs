import { askAssist, assistAvailable, rebuild } from './assist.mjs';
import { getInterface, languageOptions } from './interface.mjs';
import { activeEntries, balances, emptyLedger, entryId, LedgerFlow, localDate, meetingLoans, meetingTotal, members } from './ledger.mjs';
import { memoryArea, openLedgerStorage, storageKey } from './storage.mjs';
import { Voice } from './voice.mjs';

const byId = id => document.getElementById(id);
const localeKey = 'bol-bahi-voice-language';
let locale;
try { locale = localStorage.getItem(localeKey); } catch { /* Use Hindi by default. */ }
// First visit: start in the phone's own language when Bol Bahi supports it.
locale ??= languageOptions.find(([tag]) =>
  (navigator.languages ?? []).some(preferred => preferred.split('-')[0] === tag.split('-')[0]))?.[0];
let storage;
let sessionOnly = false;
let area;
try {
  area = window.localStorage;
  area.getItem(storageKey);
} catch {
  // Site storage is blocked. Keep the ledger for this visit only.
  area = memoryArea();
  sessionOnly = true;
}
try {
  storage = openLedgerStorage(area, navigator.locks);
} catch {
  // A damaged saved ledger stays untouched. The screen still loads so it can be inspected.
}

const flow = new LedgerFlow(storage?.data ?? emptyLedger(), {
  locale,
  save: data => {
    if (!storage) throw new Error('Ledger storage is unavailable');
    storage.save(data);
  },
});
const mic = byId('mic');
const heard = byId('heard');
const notice = byId('notice');
const status = byId('mic-status');
const command = byId('command');
let attendanceTimer;
let replyTimer;
let generation = 0;
let busy = false;
let demoActive = false;
let currentStatus = 'off';
let voiceless = false;
let assistOn = false;
// The entry the model helped read, and the entry just saved, for the card under the mic.
let assisted = false;
let lastSaved = null;

const languageSelect = byId('language');
languageSelect.replaceChildren(...languageOptions.map(([tag, label]) => {
  const option = document.createElement('option');
  option.value = tag;
  option.lang = tag.split('-')[0];
  option.textContent = label;
  return option;
}));
let ui = getInterface(flow.language.tag);
let currency = new Intl.NumberFormat(flow.language.tag);
let idleTimer;

const showNotice = message => {
  notice.textContent = message;
  notice.hidden = !message;
};

const voice = new Voice({
  status: state => {
    currentStatus = state;
    renderStatus();
    if (state === 'listening') scheduleTimers();
  },
  heard: dispatch,
  partial: text => { heard.textContent = text; },
  error: (message, fatal, silent) => {
    if (fatal) interrupt();
    // No voice for this language: replies stay on screen and the mic keeps working.
    if (silent) voiceless = true;
    showNotice(message);
    if (fatal || !voice.supported) byId('demo').open = true;
  },
});

function renderStatus() {
  status.dataset.state = currentStatus;
  status.lastChild.textContent = {
    off: demoActive ? ui.demo : ui.micOff,
    starting: ui.starting,
    listening: ui.listening,
    speaking: voiceless ? ` ${ui.silent}` : ui.speaking,
  }[currentStatus];
  mic.setAttribute('aria-pressed', String(voice.enabled));
  mic.setAttribute('aria-label', voice.enabled ? ui.micPause : ui.micStart);
  byId('mic-hint').textContent = voice.enabled
    ? (currentStatus === 'speaking' ? (voiceless ? ui.silent : ui.wait)
      : ui.oneAtATime)
    : ui.tapMic;
}

function scheduleTimers() {
  if (busy || (!demoActive && currentStatus !== 'listening')) return;
  if (!attendanceTimer && flow.phase === 'attendance') {
    attendanceTimer = setTimeout(() => {
      attendanceTimer = undefined;
      transition(() => flow.attendance(false));
    }, 5000);
  }
  if (voice.enabled && !idleTimer && flow.phase === 'closed') {
    idleTimer = setTimeout(interrupt, 14000);
  }
  if (!demoActive && !replyTimer && flow.pending) {
    replyTimer = setTimeout(() => {
      replyTimer = undefined;
      transition(() => flow.fail());
    }, 14000);
  }
}

function clearTimers() {
  clearTimeout(attendanceTimer);
  clearTimeout(replyTimer);
  clearTimeout(idleTimer);
  idleTimer = undefined;
  attendanceTimer = undefined;
  replyTimer = undefined;
}

function interrupt() {
  generation++;
  clearTimers();
  demoActive = false;
  voice.stop();
  flow.interrupt();
  assisted = false;
  lastSaved = null;
  heard.textContent = '—';
  render();
}

async function transition(change) {
  if (busy) return;
  busy = true;
  const ticket = generation;
  const previous = flow.screen;
  try {
    const update = () => ticket === generation ? change() : null;
    const before = flow.data.entries.length;
    const reply = await (storage ? storage.run(update) : update());
    if (!reply || ticket !== generation) return;
    lastSaved = flow.data.entries.length > before ? flow.data.entries.at(-1) : null;
    if (!flow.pending) assisted = false;
    clearTimers();
    render();
    if (flow.screen !== previous) byId('screen-heading').focus({ preventScroll: true });
    if (flow.pauseRequested) {
      flow.pauseRequested = false;
      demoActive = false;
      voice.stop();
    }
    voice.speak(reply, () => {
      if (demoActive && !voice.enabled) scheduleTimers();
    });
  } catch (error) {
    interrupt();
    showNotice('बही नहीं सहेजी गई। Reload and check browser storage or use current Chrome over HTTPS.');
    console.error(error);
  } finally {
    busy = false;
    if (!voice.speaking) scheduleTimers();
  }
}

async function dispatch(text, confidence) {
  if (busy) return;
  heard.textContent = text.trim() || '—';
  assisted = false;
  if (!assistOn || !flow.needsHelp(text, confidence)) {
    transition(() => flow.heard(text, confidence));
    return;
  }
  // The rules could not read this entry. Ask the model which words name the member and
  // the amounts, then hand a plain sentence built from those words back to the rules.
  busy = true;
  const ticket = generation;
  const tag = flow.language.tag;
  byId('assist-status').textContent = 'AI assist: reading…';
  const sentence = rebuild(text, await askAssist(text, tag), flow.language.labels);
  byId('assist-status').textContent = 'AI assist: on';
  busy = false;
  if (ticket !== generation || flow.language.tag !== tag) return;
  assisted = Boolean(sentence);
  transition(() => flow.heard(sentence ?? text, sentence ? undefined : confidence));
}

function submitDemo(text) {
  if (!text.trim() || busy) return;
  if (voice.enabled) interrupt();
  demoActive = true;
  showNotice('');
  dispatch(text);
  renderStatus();
}

function rupees(number) {
  return `₹${currency.format(number)}`;
}

function element(tag, content, className) {
  const item = document.createElement(tag);
  if (content != null) item.textContent = content;
  if (className) item.className = className;
  return item;
}

function renderLedger() {
  const today = localDate();
  const current = balances(flow.data);
  const active = activeEntries(flow.data);
  const labels = flow.language.labels;
  byId('ledger-rows').replaceChildren(...members.map((member, index) => {
    const row = element('tr');
    const person = element('td');
    const identity = element('div', null, 'member-cell');
    const avatar = element('span', member.label[0], `avatar avatar-${index}`);
    avatar.setAttribute('aria-hidden', 'true');
    const name = element('span', flow.name(member));
    name.lang = flow.language.tag;
    identity.append(avatar, name);
    person.append(identity);
    const entries = active.filter(entry => entry.member === member.id && entry.day === today);
    const todayText = Object.keys(labels).map(kind => {
      const total = entries.reduce((sum, entry) => sum + (entry.values[kind] ?? 0), 0);
      return total ? `${rupees(total)} ${labels[kind]}` : '';
    }).filter(Boolean).join(' · ');
    const pending = flow.pending?.member === member;
    if (pending) row.classList.add('pending');
    else if (entries.length) row.classList.add('confirmed');
    const left = element('td', rupees(current[member.id].loan));
    if (current[member.id].excess) {
      left.append(element('small', `${rupees(current[member.id].excess)} ${ui.excess}`, 'excess'));
    }
    const todayCell = element('td', todayText || '—');
    todayCell.lang = flow.language.tag;
    if (pending) todayCell.append(element('small', ui.pending, 'pending-label'));
    row.append(person, element('td', rupees(current[member.id].saving)), left,
      todayCell);
    return row;
  }));
  const reversed = new Set(flow.data.reversals?.map(event => event.entry));
  const corrections = flow.data.entries.flatMap((entry, index) => {
    if (entry.meeting !== flow.data.meeting.id || !reversed.has(entryId(entry, index))) return [];
    const member = members.find(person => person.id === entry.member);
    const values = Object.entries(entry.values).map(([kind, value]) => `${rupees(value)} ${labels[kind]}`);
    return [element('li', `${flow.name(member)} · ${values.join(' · ')}`)];
  });
  byId('corrections').hidden = !corrections.length;
  byId('correction-items').replaceChildren(...corrections);
}

// The entry waiting for a spoken yes: who, how much, and what her balances become.
function renderProposal() {
  const box = byId('proposal');
  const pending = flow.pending;
  const waiting = flow.screen === 'meeting' && pending?.member && pending.values &&
    ['confirm', 'approve', 'sure', 'duplicate'].includes(flow.phase);
  const saved = !waiting && flow.screen === 'meeting' && flow.phase === 'entries' ? lastSaved : null;
  box.hidden = !waiting && !saved;
  box.classList.toggle('saved', Boolean(saved));
  if (box.hidden) {
    box.replaceChildren();
    return;
  }
  const member = waiting ? pending.member : members.find(person => person.id === saved.member);
  // After saving, the balances already include the entry, so nothing more is added.
  const values = waiting ? pending.values : saved.values;
  const current = balances(flow.data)[member.id];
  const labels = flow.language.labels;
  const head = element('div', null, 'proposal-head');
  head.append(element('strong', flow.name(member)),
    element('span', waiting ? ui.pending : '✓', waiting ? 'proposal-tag' : 'proposal-tag done'));
  const amounts = element('div', null, 'proposal-amounts');
  for (const kind of Object.keys(labels)) {
    if (values[kind] == null) continue;
    const line = element('div', null, 'proposal-amount');
    line.append(element('span', labels[kind]), element('b', rupees(values[kind])));
    amounts.append(line);
  }
  const saving = waiting ? current.saving + (values.saving ?? 0) : current.saving;
  const loan = waiting ? Math.max(0, current.loan + (values.loan ?? 0) - (values.repayment ?? 0)) : current.loan;
  const after = element('p', `${ui.after} · ${ui.text['saving-label']} ${rupees(saving)} · ${ui.text['loan-label']} ${rupees(loan)}`, 'proposal-after');
  box.replaceChildren(head, amounts, after);
  if (waiting && assisted) box.append(element('p', 'AI helped read this sentence. Check the readback before you answer.', 'proposal-note'));
}

// Where the meeting is: roll call, entries, cash count, closed.
function renderSteps() {
  const steps = byId('steps');
  steps.hidden = flow.screen !== 'meeting';
  if (steps.hidden) return;
  const stage = flow.data.meeting?.stage ?? 'attendance';
  const order = ['attendance', 'entries', 'reconciling', 'closed'];
  const names = [ui.rollCall, ui.text['today-label'], ui.cashCount, ui.closed];
  steps.replaceChildren(...order.map((key, index) => {
    const item = element('li', names[index], index < order.indexOf(stage) ? 'done' : key === stage ? 'current' : '');
    if (key === stage) item.setAttribute('aria-current', 'step');
    return item;
  }));
}

function renderChips() {
  const chips = byId('language-chips');
  chips.hidden = flow.screen !== 'home';
  chips.setAttribute('aria-label', ui.languageLabel);
  chips.replaceChildren(...languageOptions.map(([tag, label]) => {
    const chip = element('button', label, 'chip');
    chip.type = 'button';
    chip.lang = tag.split('-')[0];
    chip.dataset.language = tag;
    chip.setAttribute('aria-pressed', String(tag === flow.language.tag));
    return chip;
  }));
}

function renderGuide() {
  const phase = flow.phase;
  const prompts = [...(ui.examples[phase] ?? [])];
  if (phase === 'home' && flow.data.meeting?.stage === 'closed') {
    prompts.push(ui.previous);
  }
  const guide = byId('examples');
  const attendance = byId('attendance');
  const options = byId('demo-options');
  byId('guide-heading').textContent = phase === 'attendance' ? ui.rollCall
    : phase === 'closed' ? ui.closed
      : ['reconciling', 'count-confirm', 'mismatch'].includes(phase) ? ui.cashCount
        : ui.guide;
  guide.replaceChildren(...prompts.map(([text, explanation]) => {
    const card = element('div', null, 'example');
    const example = element('strong', `“${text}”`);
    example.lang = flow.language.tag;
    card.append(example, element('p', explanation));
    return card;
  }));
  const demoCommands = ['entries', 'reconciling', 'count-confirm', 'mismatch'].includes(phase)
    ? [...prompts.map(([text]) => text), ui.undo] : prompts.map(([text]) => text);
  if (phase === 'name') {
    const choices = flow.pending.choices.length ? flow.pending.choices : members;
    demoCommands.splice(0, demoCommands.length, ...choices.map(member => flow.name(member)));
  }
  if (phase === 'attendance') demoCommands.push(ui.skipMember);
  options.replaceChildren(...demoCommands.map(text => {
    const button = element('button', text);
    button.type = 'button';
    button.dataset.command = text;
    return button;
  }));
  attendance.hidden = flow.screen !== 'meeting';
  if (flow.screen === 'meeting') {
    attendance.replaceChildren(...members.map(member => {
      const answer = flow.data.meeting.attendance[member.id];
      const label = answer === true ? 'present' : answer === false ? 'absent'
        : phase === 'attendance' && flow.attendanceMember === member ? 'current' : 'waiting';
      return element('span', `${flow.name(member)} · ${ui.attendance[label]}`, `attendance-name ${label}`);
    }));
  }
}

function render() {
  const meeting = flow.screen === 'meeting';
  const heading = byId('screen-heading');
  heading.replaceChildren(meeting ? ui.meeting : ui.home, element('span', '.'));
  byId('screen-subheading').textContent = meeting ? ui.oneAtATime
    : ui.tagline;
  byId('prompt').textContent = flow.prompt;
  byId('ledger').hidden = !meeting;
  // Home offers the language buttons, so the compact picker is only needed during a meeting.
  byId('language-field').hidden = !meeting;
  byId('total-amount').textContent = rupees(meetingTotal(flow.data));
  const issued = meetingLoans(flow.data);
  byId('loan-total').textContent = issued ? `${ui.issued} · ${rupees(issued)}` : '';
  const cash = flow.data.meeting?.cash;
  const tally = byId('cash-count');
  tally.hidden = !meeting || (!cash && flow.phase !== 'mismatch');
  if (!tally.hidden) {
    const expected = cash?.expected ?? meetingTotal(flow.data);
    const actual = cash ? cash.actual : flow.pending.actual;
    const difference = actual === null ? null : actual - expected;
    tally.dataset.result = difference === 0 ? 'matched' : 'review';
    tally.textContent = difference === null ? ui.unverified
      : `${ui.expected} ${rupees(expected)} · ${ui.counted} ${rupees(actual)} · ${difference === 0
        ? ui.matched
        : `${rupees(Math.abs(difference))} ${difference < 0 ? ui.short : ui.extra}`}`;
  }
  renderStatus();
  renderGuide();
  renderProposal();
  renderChips();
  renderSteps();
  if (meeting) renderLedger();
  else byId('ledger-rows').replaceChildren();
}

mic.addEventListener('click', () => {
  clearTimers();
  demoActive = false;
  showNotice('');
  if (voice.enabled) {
    interrupt();
    return;
  }
  flow.interrupt();
  voiceless = false;
  voice.silentLocale = null;
  render();
  voice.start(flow.prompt);
});

byId('home-link').addEventListener('click', () => {
  interrupt();
  showNotice('');
  flow.home();
  render();
  byId('screen-heading').focus({ preventScroll: true });
});

byId('demo-form').addEventListener('submit', event => {
  event.preventDefault();
  if (busy) return;
  submitDemo(command.value);
  command.value = '';
});

byId('demo-options').addEventListener('click', event => {
  const button = event.target.closest('button[data-command]');
  if (!button || busy) return;
  if (button.dataset.command === ui.skipMember) {
    if (voice.enabled) interrupt();
    demoActive = true;
    transition(() => flow.attendance(false));
  } else {
    submitDemo(button.dataset.command);
  }
  if (!byId('demo').hidden) command.focus({ preventScroll: true });
});

window.addEventListener('storage', event => {
  if (event.key !== storageKey && event.key !== null) return;
  interrupt();
  showNotice('बही दूसरी टैब में बदली। Reload to see the latest ledger.');
});

document.addEventListener('visibilitychange', () => { if (document.hidden) interrupt(); });
const speechTextNodes = document.querySelectorAll('main [lang="hi"]');
function renderLanguage() {
  const tag = flow.language.tag;
  ui = getInterface(tag);
  document.querySelector('main').lang = tag;
  for (const node of speechTextNodes) node.lang = tag;
  voice.locale = tag;
  voice.messages = ui;
  currency = new Intl.NumberFormat(tag);
  languageSelect.value = tag;
  for (const [id, text] of Object.entries(ui.text)) {
    byId(id).textContent = text;
  }
  command.placeholder = ui.inputPlaceholder;
  byId('brand-sub').textContent = ui.home;
  byId('top-note').textContent = `Voice-first ledger for self-help groups · ${languageOptions.length} languages`;
}
function chooseLanguage(tag) {
  interrupt();
  voiceless = false;
  flow.setLanguage(tag);
  try { localStorage.setItem(localeKey, flow.language.tag); } catch { /* Still apply the choice. */ }
  renderLanguage();
  showNotice('');
  render();
}
languageSelect.addEventListener('change', () => chooseLanguage(languageSelect.value));
byId('language-chips').addEventListener('click', event => {
  const chip = event.target.closest('button[data-language]');
  if (chip && chip.dataset.language !== flow.language.tag) chooseLanguage(chip.dataset.language);
});

flow.home();
renderLanguage();
render();
if (!storage) showNotice('बही उपलब्ध नहीं है। The saved ledger could not be read. Clear this site’s data to start again.');
else if (sessionOnly) showNotice('This browser blocks site storage. Entries last until this tab is closed.');
else if (!window.isSecureContext) showNotice('The microphone needs HTTPS or localhost. Type a demo command to try the full flow here.');
if (!window.isSecureContext || !voice.supported) byId('demo').open = true;

// AI assist is on only when the server has a key. Otherwise the app runs on its rules alone.
assistAvailable().then(on => {
  assistOn = on;
  byId('assist-status').textContent = on ? 'AI assist: on' : 'AI assist: key not set';
});
