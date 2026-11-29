import { activeEntries, balances, emptyLedger, entryId, formatAmount, LedgerFlow, localDate, meetingLoans, meetingTotal, members } from './ledger.mjs';
import { openLedgerStorage, storageKey } from './storage.mjs';
import { Voice } from './voice.mjs';

const byId = id => document.getElementById(id);
let storage;
try {
  storage = openLedgerStorage(localStorage, navigator.locks);
} catch {
  // Fall back to a readable demo without overwriting a damaged or blocked ledger.
}

const flow = new LedgerFlow(storage?.data ?? emptyLedger(), {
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

const examples = {
  home: [
    ['मीटिंग शुरू', 'Start or resume the group meeting'],
    ['मेरा हिसाब बताओ, सुनीता', 'Hear your balance in private'],
  ],
  attendance: [['हाज़िर', 'Answer when your name is called']],
  entries: [
    ['सुनीता, पचास रुपये बचत, दो सौ किस्त', 'Record savings and a repayment'],
    ['गीता को पाँच हज़ार कर्ज़', 'Propose a loan for group approval'],
    ['मीटिंग ख़त्म', 'Start the cash count'],
  ],
  name: [['सुनीता', 'Say your name clearly']],
  amount: [['दो सौ', 'Repeat the amount']],
  confirm: [['हाँ', 'Save the entry'], ['नहीं', 'Say the entry again']],
  approve: [['मंज़ूर', 'Leader confirms after the group agrees'], ['गलत', 'Say the entry again']],
  sure: [['पक्का', 'Read the entry back for confirmation'], ['नहीं', 'Say the entry again']],
  duplicate: [['दोबारा', 'Only if this is a separate payment'], ['नहीं', 'Discard the proposed repeat']],
  private: [['निजी', 'Use earphones or move somewhere private']],
  reconciling: [['बिना गिने', 'Close without a verified count']],
  'count-confirm': [['हाँ', 'Confirm the counted amount'], ['नहीं', 'Count again']],
  mismatch: [['फ़र्क दर्ज करो', 'Close with the recorded difference']],
  closed: [],
};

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
  error: (message, fatal) => {
    if (fatal) interrupt();
    showNotice(message);
    if (fatal || !voice.supported) byId('demo').open = true;
  },
});

function renderStatus() {
  status.dataset.state = currentStatus;
  status.lastChild.textContent = {
    off: demoActive ? ' डेमो · Demo' : ' माइक बंद · Mic off',
    starting: ' माइक शुरू हो रहा है…',
    listening: ' सुन रहे हैं · Listening',
    speaking: ' बोल रहे हैं · Speaking',
  }[currentStatus];
  mic.setAttribute('aria-pressed', String(voice.enabled));
  mic.setAttribute('aria-label', voice.enabled ? 'Pause microphone' : 'Start listening');
  byId('mic-hint').textContent = voice.enabled
    ? (currentStatus === 'speaking' ? 'आवाज़ पूरी होने दें।' : 'एक एक करके बोलिए।')
    : 'बोलने के लिए माइक दबाइए।';
}

function scheduleTimers() {
  if (busy || (!demoActive && currentStatus !== 'listening')) return;
  if (!attendanceTimer && flow.phase === 'attendance') {
    attendanceTimer = setTimeout(() => {
      attendanceTimer = undefined;
      transition(() => flow.attendance(false));
    }, 5000);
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
  attendanceTimer = undefined;
  replyTimer = undefined;
}

function interrupt() {
  generation++;
  clearTimers();
  demoActive = false;
  voice.stop();
  flow.interrupt();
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
    const reply = await (storage ? storage.run(update) : update());
    if (!reply || ticket !== generation) return;
    clearTimers();
    render();
    if (flow.screen !== previous) byId('screen-heading').focus({ preventScroll: true });
    if (flow.phase === 'closed') {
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

function dispatch(text, confidence) {
  if (busy) return;
  heard.textContent = text.trim() || '—';
  transition(() => flow.heard(text, confidence));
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
  return `₹${formatAmount(number)}`;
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
  const labels = { saving: 'बचत', repayment: 'किस्त', loan: 'कर्ज़' };
  byId('ledger-rows').replaceChildren(...members.map((member, index) => {
    const row = element('tr');
    const person = element('td');
    const identity = element('div', null, 'member-cell');
    const avatar = element('span', member.label[0], `avatar avatar-${index}`);
    avatar.setAttribute('aria-hidden', 'true');
    const name = element('span', member.name);
    name.lang = 'hi';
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
      left.append(element('small', `${rupees(current[member.id].excess)} अतिरिक्त`, 'excess'));
    }
    const todayCell = element('td', todayText || '—');
    todayCell.lang = 'hi';
    if (pending) todayCell.append(element('small', 'पुष्टि बाकी', 'pending-label'));
    row.append(person, element('td', rupees(current[member.id].saving)), left,
      todayCell);
    return row;
  }));
  const reversed = new Set(flow.data.reversals?.map(event => event.entry));
  const corrections = flow.data.entries.flatMap((entry, index) => {
    if (entry.meeting !== flow.data.meeting.id || !reversed.has(entryId(entry, index))) return [];
    const member = members.find(person => person.id === entry.member);
    const values = Object.entries(entry.values).map(([kind, value]) => `${rupees(value)} ${labels[kind]}`);
    return [element('li', `${member.name} · ${values.join(' · ')}`)];
  });
  byId('corrections').hidden = !corrections.length;
  byId('correction-items').replaceChildren(...corrections);
}

function renderGuide() {
  const phase = flow.phase;
  const prompts = [...(examples[phase] ?? [])];
  if (phase === 'home' && flow.data.meeting?.stage === 'closed') {
    prompts.push(['पिछली बैठक', 'Hear the previous meeting’s cash result']);
  }
  const guide = byId('examples');
  const attendance = byId('attendance');
  const options = byId('demo-options');
  byId('guide-heading').textContent = phase === 'attendance' ? 'हाज़िरी · Roll call'
    : phase === 'closed' ? 'बैठक पूरी · Meeting complete'
      : ['reconciling', 'count-confirm', 'mismatch'].includes(phase) ? 'पैसे की गिनती · Cash count'
        : 'क्या बोलें · What to say';
  guide.replaceChildren(...prompts.map(([text, explanation]) => {
    const card = element('div', null, 'example');
    const example = element('strong', `“${text}”`);
    example.lang = 'hi';
    card.append(example, element('p', explanation));
    return card;
  }));
  const demoCommands = ['entries', 'reconciling', 'count-confirm', 'mismatch'].includes(phase)
    ? [...prompts.map(([text]) => text), 'पिछला गलत है'] : prompts.map(([text]) => text);
  if (phase === 'name') {
    const choices = flow.pending.choices.length ? flow.pending.choices : members;
    demoCommands.splice(0, demoCommands.length, ...choices.map(member => member.name));
  }
  if (phase === 'attendance') demoCommands.push('Skip member');
  options.replaceChildren(...demoCommands.map(text => {
    const button = element('button', text);
    button.type = 'button';
    button.dataset.command = text;
    return button;
  }));
  byId('demo').hidden = phase === 'closed';
  attendance.hidden = flow.screen !== 'meeting';
  if (flow.screen === 'meeting') {
    attendance.replaceChildren(...members.map(member => {
      const answer = flow.data.meeting.attendance[member.id];
      const label = answer === true ? 'present' : answer === false ? 'absent'
        : phase === 'attendance' && flow.attendanceMember === member ? 'current' : 'waiting';
      const statusLabel = { current: 'बुलाया', present: 'हाज़िर', absent: 'ग़ैरहाज़िर', waiting: 'बाकी' };
      return element('span', `${member.name} · ${statusLabel[label]}`, `attendance-name ${label}`);
    }));
  }
}

function render() {
  const meeting = flow.screen === 'meeting';
  const heading = byId('screen-heading');
  heading.replaceChildren(meeting ? 'समूह की बैठक' : 'बोलने वाली बही', element('span', '.'));
  byId('screen-subheading').textContent = meeting ? 'एक एक करके बोलिए।' : 'अपना पैसा। अपना हिसाब। अपनी आवाज़।';
  byId('prompt').textContent = flow.prompt;
  byId('ledger').hidden = !meeting;
  byId('total-amount').textContent = rupees(meetingTotal(flow.data));
  const issued = meetingLoans(flow.data);
  byId('loan-total').textContent = issued ? `कर्ज़ दिए · ${rupees(issued)}` : '';
  const cash = flow.data.meeting?.cash;
  const tally = byId('cash-count');
  tally.hidden = !meeting || (!cash && flow.phase !== 'mismatch');
  if (!tally.hidden) {
    const expected = cash?.expected ?? meetingTotal(flow.data);
    const actual = cash ? cash.actual : flow.pending.actual;
    const difference = actual === null ? null : actual - expected;
    tally.dataset.result = difference === 0 ? 'matched' : 'review';
    tally.textContent = difference === null ? 'गिनती दर्ज नहीं हुई · Cash unverified'
      : `हिसाब ${rupees(expected)} · गिनती ${rupees(actual)} · ${difference === 0
        ? 'गिनती मिली' : `${rupees(Math.abs(difference))} ${difference < 0 ? 'कम' : 'ज़्यादा'}`}`;
  }
  renderStatus();
  renderGuide();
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
  if (flow.phase === 'closed') {
    flow.home();
    render();
  }
  voice.start(flow.screen === 'meeting' ? flow.prompt : undefined);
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
  if (button.dataset.command === 'Skip member') {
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
flow.home();
render();
if (!storage || !navigator.locks) showNotice('बही उपलब्ध नहीं है। Check browser storage and use localhost or HTTPS.');
