import { balances, emptyLedger, formatAmount, LedgerFlow, localDate, meetingTotal, members } from './ledger.mjs';
import { Voice } from './voice.mjs';

const byId = id => document.getElementById(id);
const storageKey = 'bol-bahi-ledger-v1';
let storedValue = null;
let storageProblem = false;
let initial = emptyLedger();
try {
  storedValue = localStorage.getItem(storageKey);
  if (storedValue) initial = JSON.parse(storedValue);
  if (!Array.isArray(initial?.entries)) throw new Error('Invalid ledger');
} catch {
  initial = emptyLedger();
  storageProblem = true;
}

function save(data) {
  if (storageProblem || localStorage.getItem(storageKey) !== storedValue) throw new Error('Ledger storage changed');
  const updated = JSON.stringify(data);
  localStorage.setItem(storageKey, updated);
  storedValue = updated;
}

const flow = new LedgerFlow(initial, { save });
const mic = byId('mic');
const heard = byId('heard');
const notice = byId('notice');
const status = byId('mic-status');
const command = byId('command');
let timeout;
let demoActive = false;
let currentStatus = 'off';

const examples = {
  home: [
    ['Meeting shuru', 'Start or resume the group meeting'],
    ['Mera hisaab batao, Sunita', 'Hear savings, loan balance and next instalment'],
  ],
  attendance: [['Haazir', 'Answer when your name is called']],
  entries: [
    ['Sunita, pachaas rupaye bachat, do sau kist', 'Record savings and a repayment'],
    ['Geeta ko paanch hazaar karz', 'Propose a loan for group approval'],
    ['Meeting khatam', 'Hear the cash total for this meeting'],
  ],
  name: [['Sunita', 'Say your name clearly']],
  amount: [['Do sau', 'Repeat the amount']],
  confirm: [['Haan', 'Save the entry'], ['Nahi', 'Say the entry again']],
  approve: [['Manzoor', 'Approve the loan'], ['Galat', 'Say the entry again']],
  sure: [['Pakka', 'Read the entry back for confirmation'], ['Nahi', 'Say the entry again']],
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
    if (state === 'listening') scheduleAttendance();
  },
  heard: dispatch,
  partial: text => { heard.textContent = text; },
  error: (message, fatal) => {
    if (fatal) clearAttendance();
    showNotice(message);
    if (fatal || !voice.supported) byId('demo').open = true;
  },
});

function renderStatus() {
  status.dataset.state = currentStatus;
  status.lastChild.textContent = {
    off: demoActive ? ' Demo input' : ' Mic off',
    starting: ' Connecting…',
    listening: ' Listening',
    speaking: ' Speaking',
  }[currentStatus];
  mic.setAttribute('aria-pressed', String(voice.enabled));
  mic.setAttribute('aria-label', voice.enabled ? 'Pause microphone' : 'Start listening');
  byId('mic-hint').textContent = voice.enabled
    ? (currentStatus === 'speaking' ? 'Wait for the prompt to finish' : 'Speak one at a time')
    : 'Tap the microphone to listen';
}

function scheduleAttendance() {
  if (timeout !== undefined || flow.phase !== 'attendance') return;
  if (!demoActive && currentStatus !== 'listening') return;
  timeout = setTimeout(() => {
    timeout = undefined;
    transition(() => flow.attendance(false));
  }, 5000);
}

function clearAttendance() {
  clearTimeout(timeout);
  timeout = undefined;
}

function transition(change) {
  const previous = flow.screen;
  try {
    const reply = change();
    if (!reply) return;
    clearAttendance();
    render();
    if (flow.screen !== previous) byId('screen-heading').focus({ preventScroll: true });
    if (flow.phase === 'closed') {
      demoActive = false;
      voice.stop();
    }
    voice.speak(reply, () => {
      if (demoActive && !voice.enabled) scheduleAttendance();
    });
  } catch (error) {
    clearAttendance();
    demoActive = false;
    voice.stop();
    showNotice('The ledger could not save. Check browser storage or reload to get the latest ledger.');
    console.error(error);
  }
}

function dispatch(text, confidence) {
  heard.textContent = text.trim() || '—';
  transition(() => flow.heard(text, confidence));
}

function submitDemo(text) {
  if (!text.trim()) return;
  if (voice.enabled) voice.stop();
  demoActive = true;
  showNotice('');
  dispatch(text);
  renderStatus();
  if (!voice.speaking) scheduleAttendance();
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
    const entries = flow.data.entries.filter(entry => entry.member === member.id && entry.day === today);
    const labels = { saving: 'saved', repayment: 'repaid', loan: 'loan' };
    const todayText = Object.keys(labels).map(kind => {
      const total = entries.reduce((sum, entry) => sum + (entry.values[kind] ?? 0), 0);
      return total ? `${rupees(total)} ${labels[kind]}` : '';
    }).filter(Boolean).join(' · ');
    if (entries.length) row.classList.add('confirmed');
    const left = element('td', rupees(current[member.id].loan));
    if (current[member.id].excess) {
      left.append(element('small', `${rupees(current[member.id].excess)} extra`, 'excess'));
    }
    row.append(person, element('td', rupees(current[member.id].saving)), left,
      element('td', todayText || '—'));
    return row;
  }));
}

function renderGuide() {
  const phase = flow.phase;
  const prompts = examples[phase] ?? [];
  const guide = byId('examples');
  const attendance = byId('attendance');
  const options = byId('demo-options');
  byId('guide-heading').textContent = phase === 'attendance' ? 'Roll call'
    : phase === 'closed' ? 'Meeting complete' : 'What to say';
  guide.replaceChildren(...prompts.map(([text, explanation]) => {
    const card = element('div', null, 'example');
    card.append(element('strong', `“${text}”`), element('p', explanation));
    return card;
  }));
  const demoCommands = phase === 'entries'
    ? [...prompts.map(([text]) => text), 'Pichla galat hai'] : prompts.map(([text]) => text);
  if (phase === 'name') {
    const choices = flow.pending.choices.length ? flow.pending.choices : members;
    demoCommands.splice(0, demoCommands.length, ...choices.map(member => member.label));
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
      return element('span', `${member.label} · ${label === 'current' ? 'called' : label}`, `attendance-name ${label}`);
    }));
  }
}

function render() {
  const meeting = flow.screen === 'meeting';
  const heading = byId('screen-heading');
  heading.replaceChildren(meeting ? 'Group meeting' : 'Your talking ledger', element('span', '.'));
  byId('screen-subheading').textContent = meeting ? 'एक एक करके बोलिए।' : 'बोलिए और अपना हिसाब सुनिए।';
  byId('prompt').textContent = flow.prompt;
  byId('ledger-subtitle').textContent = meeting && flow.phase === 'closed'
    ? 'Meeting closed · compare with cash on hand' : 'Five sample members';
  byId('total').hidden = !meeting;
  byId('total-amount').textContent = rupees(meetingTotal(flow.data));
  renderStatus();
  renderGuide();
  renderLedger();
}

mic.addEventListener('click', () => {
  clearAttendance();
  demoActive = false;
  showNotice('');
  if (voice.enabled) {
    voice.stop();
    return;
  }
  if (flow.phase === 'closed') {
    flow.home();
    render();
  }
  voice.start();
});

byId('home-link').addEventListener('click', () => {
  voice.stop();
  clearAttendance();
  demoActive = false;
  heard.textContent = '—';
  showNotice('');
  flow.home();
  render();
  byId('screen-heading').focus({ preventScroll: true });
});

byId('demo-form').addEventListener('submit', event => {
  event.preventDefault();
  submitDemo(command.value);
  command.value = '';
});

byId('demo-options').addEventListener('click', event => {
  const button = event.target.closest('button[data-command]');
  if (!button) return;
  if (button.dataset.command === 'Skip member') {
    if (voice.enabled) voice.stop();
    demoActive = true;
    transition(() => flow.attendance(false));
  } else {
    submitDemo(button.dataset.command);
  }
});

window.addEventListener('storage', event => {
  if (event.key !== storageKey && event.key !== null) return;
  demoActive = false;
  voice.stop();
  clearAttendance();
  showNotice('This ledger changed in another tab. Reload before adding an entry.');
});

flow.home();
render();
if (storageProblem) showNotice('The saved ledger could not be loaded. Check browser storage before starting.');
