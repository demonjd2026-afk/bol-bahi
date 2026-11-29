import { emptyLedger, entryId, members } from './ledger.mjs';
import { kinds } from './words.mjs';

export const storageKey = 'bol-bahi-ledger-v1';
const memberIds = new Set(members.map(member => member.id));
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const nonempty = value => typeof value === 'string' && value.length > 0;

export function decodeLedger(source) {
  if (source === null) return emptyLedger();
  const data = JSON.parse(source);
  const validMeeting = meeting => object(meeting) && nonempty(meeting.id) &&
    ['attendance', 'entries', 'reconciling', 'closed'].includes(meeting.stage) &&
    object(meeting.attendance) &&
    Object.entries(meeting.attendance).every(([id, present]) => memberIds.has(id) && typeof present === 'boolean') &&
    (meeting.stage !== 'attendance' || Object.keys(meeting.attendance).length < members.length);
  if (!object(data) || !Array.isArray(data.entries) || (data.meeting !== null && !validMeeting(data.meeting))) {
    throw new Error('Invalid saved ledger');
  }
  const { entries, meeting, pastMeetings = [], reversals = [] } = data;
  const ids = new Set();
  for (const [index, entry] of entries.entries()) {
    if (!object(entry) || !memberIds.has(entry.member) || !nonempty(entry.meeting) ||
        typeof entry.day !== 'string' || !/^\d{4}-\d{1,2}-\d{1,2}$/.test(entry.day) ||
        !object(entry.values) || !Object.keys(entry.values).length ||
        (entry.id !== undefined && !nonempty(entry.id)) ||
        ('loan' in entry.values && Object.keys(entry.values).length !== 1) ||
        !Object.entries(entry.values).every(([kind, value]) =>
          kinds.includes(kind) && Number.isSafeInteger(value) && value > 0 && value <= 9999999)) {
      throw new Error('Invalid saved entry');
    }
    const id = entryId(entry, index);
    if (ids.has(id)) throw new Error('Duplicate entry identifiers');
    ids.add(id);
  }
  if (!Array.isArray(pastMeetings) || !pastMeetings.every(item => validMeeting(item) && item.stage === 'closed') ||
      !Array.isArray(reversals)) throw new Error('Invalid ledger history');
  for (const reversal of reversals) {
    if (!object(reversal) || !ids.delete(reversal.entry) || !nonempty(reversal.at)) {
      throw new Error('Invalid saved reversal');
    }
  }
  for (const item of [...pastMeetings, meeting]) {
    if (!item || item.cash === undefined) continue;
    const cash = item.cash;
    if (!object(cash) || item.stage !== 'closed' || !Number.isSafeInteger(cash.expected) ||
        cash.expected < 0 || !Number.isSafeInteger(cash.loans) || cash.loans < 0) {
      throw new Error('Invalid saved cash count');
    }
    const difference = cash.actual === null ? null : cash.actual - cash.expected;
    const result = difference === null ? 'unverified' : difference === 0 ? 'matched' : 'discrepant';
    if ((cash.actual !== null && (!Number.isSafeInteger(cash.actual) || cash.actual < 0)) ||
        cash.difference !== difference || cash.result !== result) throw new Error('Invalid saved cash count');
  }
  return { entries, meeting, pastMeetings, reversals };
}

export function openLedgerStorage(area, locks) {
  const key = storageKey;
  let snapshot = area.getItem(key);
  const data = decodeLedger(snapshot);
  let locked = false;
  return {
    data,
    run: change => {
      if (!locks?.request) throw new Error('Web Locks is unavailable');
      return locks.request(key, () => {
        locked = true;
        try {
          if (area.getItem(key) !== snapshot) throw new Error('The ledger changed in another tab');
          return change();
        } finally {
          locked = false;
        }
      });
    },
    save: updated => {
      if (!locked) throw new Error('A ledger write requires a lock');
      const next = JSON.stringify(updated);
      area.setItem(key, next);
      snapshot = next;
    },
  };
}
