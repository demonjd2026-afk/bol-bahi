// Optional AI assist, browser side. The server may return the words in an unclear sentence
// that name the member, each amount and its kind. This module turns those spans back into
// a plain sentence for the normal rules. Nothing the model says is trusted directly:
// every span must appear in what was heard, and the rules still read the name and the
// number themselves, ask their usual questions and wait for the spoken confirmation.
import { plain } from './words.mjs';

const kinds = ['saving', 'repayment', 'loan'];

export function rebuild(heard, reply, labels) {
  if (!reply?.ok || typeof reply.member !== 'string' || !Array.isArray(reply.parts)) return null;
  const source = plain(heard);
  const copied = span => typeof span === 'string' && span.trim() !== '' && span.length <= 80 &&
    source.includes(plain(span.trim()));
  if (!copied(reply.member) || !reply.parts.length || reply.parts.length > 2) return null;
  const seen = new Set();
  const pieces = [reply.member.trim()];
  for (const part of reply.parts) {
    if (!kinds.includes(part?.kind) || seen.has(part.kind) || !copied(part.amount)) return null;
    seen.add(part.kind);
    pieces.push(part.amount.trim(), labels[part.kind]);
  }
  return pieces.join(' ');
}

export async function askAssist(text, locale, request = globalThis.fetch) {
  try {
    const response = await request('./api/interpret', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, locale }),
      signal: AbortSignal.timeout(7000),
    });
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

export async function assistAvailable(request = globalThis.fetch) {
  try {
    const response = await request('./api/status', { signal: AbortSignal.timeout(4000) });
    return response.ok && (await response.json()).assist === true;
  } catch {
    // A plain static host has no server side. The app then runs on its rules alone.
    return false;
  }
}
