import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { assistConfig, checkReply, createAssist } from '../assist.mjs';
import { createApp } from '../server.mjs';
import { rebuild } from '../src/assist.mjs';
import { languages } from '../src/languages.mjs';
import { emptyLedger, LedgerFlow } from '../src/ledger.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const servers = [];
after(() => servers.forEach(server => server.close()));

async function start(options) {
  const server = createApp(root, options);
  servers.push(server);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (body, headers = {}) => fetch(`${base}/api/interpret`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
  return { base, post };
}

// A stand-in for the provider that records what the server sent it.
function provider(reply, format = 'chat') {
  const calls = [];
  const fake = async (url, init) => {
    calls.push({ url, headers: init.headers, body: JSON.parse(init.body) });
    if (reply instanceof Error) throw reply;
    if (typeof reply === 'number') return new Response('upstream detail that must not leak', { status: reply });
    const text = typeof reply === 'string' ? reply : JSON.stringify(reply);
    return Response.json(format === 'messages'
      ? { content: [{ type: 'text', text }] }
      : { choices: [{ message: { content: text } }] });
  };
  return { fake, calls };
}

const sentence = 'Sunita ne aaj pachaas diye bachat mein';
const good = { member: 'Sunita', parts: [{ kind: 'saving', amount: 'pachaas' }] };

test('without a key the app still serves and the assist reports key not set', async () => {
  const { base, post } = await start({ env: {} });
  assert.equal((await fetch(`${base}/`)).status, 200);
  assert.deepEqual(await (await fetch(`${base}/api/status`)).json(), { assist: false });
  const response = await post({ text: sentence, locale: 'hi-IN' });
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { ok: false, reason: 'key-not-set' });
});

test('the provider is chosen from the key and can be overridden', () => {
  assert.equal(assistConfig({}).enabled, false);
  assert.equal(assistConfig({ BOLBAHI_API_KEY: '   ' }).enabled, false);
  assert.equal(assistConfig({ BOLBAHI_API_KEY: 'sk-ant-x' }).provider, 'anthropic');
  assert.equal(assistConfig({ BOLBAHI_API_KEY: 'AIzaX' }).provider, 'gemini');
  assert.equal(assistConfig({ BOLBAHI_API_KEY: 'sk-x' }).provider, 'openai');
  const custom = assistConfig({ BOLBAHI_API_KEY: 'k', BOLBAHI_LLM_PROVIDER: 'Gemini', BOLBAHI_LLM_MODEL: 'm1' });
  assert.equal(custom.provider, 'gemini');
  assert.equal(custom.model, 'm1');
  // The key is never sent to a plain HTTP address.
  assert.equal(assistConfig({ BOLBAHI_API_KEY: 'k', BOLBAHI_LLM_BASE_URL: 'http://example.test/v1' }).enabled, false);
});

test('a valid reply returns only spans copied from the sentence, and never the key', async () => {
  const { fake, calls } = provider(good);
  const { base, post } = await start({ env: { BOLBAHI_API_KEY: 'sk-secret-123' }, fetch: fake });
  assert.deepEqual(await (await fetch(`${base}/api/status`)).json(), { assist: true });
  const response = await post({ text: sentence, locale: 'hi-IN' });
  const body = await response.json();
  assert.deepEqual(body, { ok: true, ...good });
  assert.doesNotMatch(JSON.stringify(body) + JSON.stringify([...response.headers]), /sk-secret/);
  assert.equal(calls[0].url, 'https://api.openai.com/v1/chat/completions');
  assert.equal(calls[0].headers.authorization, 'Bearer sk-secret-123');
  assert.match(calls[0].body.messages[1].content, /pachaas/);
});

test('the Anthropic wire format is used for an Anthropic key', async () => {
  const { fake, calls } = provider(good, 'messages');
  const { post } = await start({ env: { BOLBAHI_API_KEY: 'sk-ant-secret' }, fetch: fake });
  assert.deepEqual(await (await post({ text: sentence, locale: 'hi-IN' })).json(), { ok: true, ...good });
  assert.equal(calls[0].url, 'https://api.anthropic.com/v1/messages');
  assert.equal(calls[0].headers['x-api-key'], 'sk-ant-secret');
  assert.equal(calls[0].body.max_tokens, 300);
});

test('replies that invent, translate or misshape anything are refused', () => {
  for (const reply of [
    { member: 'Sunita', parts: [{ kind: 'saving', amount: '500' }] },          // amount not in the sentence
    { member: 'Geeta', parts: [{ kind: 'saving', amount: 'pachaas' }] },        // member not in the sentence
    { member: 'Sunita', parts: [{ kind: 'gift', amount: 'pachaas' }] },         // unknown kind
    { member: 'Sunita', parts: [{ kind: 'saving', amount: 50 }] },              // a number, not a span
    { member: 'Sunita', parts: [{ kind: 'saving', amount: 'pachaas' }, { kind: 'saving', amount: 'aaj' }] },
    { member: 'Sunita', parts: [{}, {}, {}] },
    { member: 'Sunita' },
    { member: 'x'.repeat(81), parts: [] },
  ]) {
    assert.equal(checkReply(JSON.stringify(reply), sentence), null, JSON.stringify(reply));
  }
  assert.equal(checkReply('I cannot help with that.', sentence), null);
  assert.equal(checkReply('{"member": "Sunita", "parts": [', sentence), null);
  // Text around the JSON is tolerated, the content is still checked.
  assert.deepEqual(checkReply(`Here you go: ${JSON.stringify(good)}`, sentence), good);
  assert.deepEqual(checkReply('{"member":"","parts":[]}', sentence), { member: '', parts: [] });
});

test('bad input, other sites, oversized bodies and provider failures are handled safely', async () => {
  const { fake, calls } = provider(500);
  const { base, post } = await start({ env: { BOLBAHI_API_KEY: 'sk-secret' }, fetch: fake });
  assert.equal((await post({ text: '', locale: 'hi-IN' })).status, 400);
  assert.equal((await post({ text: 'x'.repeat(301), locale: 'hi-IN' })).status, 400);
  assert.equal((await post({ text: sentence, locale: 'xx-XX' })).status, 400);
  assert.equal((await post({ text: 42, locale: 'hi-IN' })).status, 400);
  assert.equal((await post('not json')).status, 400);
  assert.equal((await post('null')).status, 400);
  assert.equal((await post(JSON.stringify({ text: 'y'.repeat(5000), locale: 'hi-IN' }))).status, 413);
  assert.equal((await post({ text: sentence, locale: 'hi-IN' }, { Origin: 'https://evil.example' })).status, 403);
  assert.equal((await post({ text: sentence, locale: 'hi-IN' }, { 'Sec-Fetch-Site': 'cross-site' })).status, 403);
  assert.equal((await post({ text: sentence, locale: 'hi-IN' }, { 'Content-Type': 'text/plain' })).status, 415);
  assert.equal((await fetch(`${base}/api/interpret`)).status, 405);
  assert.equal(calls.length, 0);
  const failed = await post({ text: sentence, locale: 'hi-IN' });
  assert.equal(failed.status, 502);
  assert.deepEqual(await failed.json(), { ok: false, reason: 'unavailable' });

  const down = createAssist({ env: { BOLBAHI_API_KEY: 'k' }, fetch: provider(new Error('network sk-secret')).fake });
  assert.deepEqual(await down.interpret({ text: sentence, locale: 'hi-IN' }, 'a'), { status: 502, body: { ok: false, reason: 'unavailable' } });
  const vague = createAssist({ env: { BOLBAHI_API_KEY: 'k' }, fetch: provider('no json here').fake });
  assert.deepEqual((await vague.interpret({ text: sentence, locale: 'hi-IN' }, 'a')).body, { ok: false, reason: 'unclear' });
});

test('calls are limited per caller and per day', async () => {
  let time = 1000;
  const { fake, calls } = provider(good);
  const assist = createAssist({ env: { BOLBAHI_API_KEY: 'k' }, fetch: fake, now: () => time });
  const ask = who => assist.interpret({ text: sentence, locale: 'hi-IN' }, who);
  for (let call = 0; call < 12; call++) assert.equal((await ask('one')).status, 200);
  assert.equal((await ask('one')).status, 429);
  assert.equal((await ask('two')).status, 200);
  time += 61000;
  assert.equal((await ask('one')).status, 200);
  // The daily ceiling holds even when every call comes from a new address.
  for (let call = calls.length; call < 600; call++) {
    time += 10;
    assert.equal((await ask(`caller-${call}`)).status, 200);
  }
  assert.equal((await ask('fresh')).status, 429);
  time += 86400001;
  assert.equal((await ask('fresh')).status, 200);
});

function meeting(locale = 'hi-IN') {
  let saved = emptyLedger();
  const flow = new LedgerFlow(saved, { locale, save: data => { saved = structuredClone(data); }, id: () => 'm' });
  flow.heard('Meeting shuru');
  for (let member = 0; member < 5; member++) flow.attendance(true);
  return { flow, saved: () => saved };
}

test('help is requested only for meeting entries the rules cannot read', () => {
  const { flow } = meeting();
  assert.equal(flow.needsHelp(sentence), true);
  assert.equal(flow.needsHelp('Sunita ne aaj pachaas rupaye diye'), true);        // no payment word
  assert.equal(flow.needsHelp(sentence, 0.2), false);                             // low confidence
  assert.equal(flow.needsHelp('Sunita, pachaas rupaye bachat'), false);           // rules read it
  assert.equal(flow.needsHelp('Sunta pachaas bachat'), false);                    // rules ask which name
  assert.equal(flow.needsHelp('पूनम, बचत'), false);                                // rules ask the amount
  assert.equal(flow.needsHelp('मीटिंग ख़त्म'), false);
  assert.equal(flow.needsHelp('पिछला गलत है'), false);
  assert.equal(flow.needsHelp('हाँ'), false);
  assert.equal(flow.needsHelp('x'.repeat(301)), false);
  flow.heard('Sunita, pachaas rupaye bachat');
  assert.equal(flow.needsHelp(sentence), false);                                  // a reply is pending
  flow.home();
  assert.equal(flow.needsHelp(sentence), false);                                  // not in a meeting
});

test('an assisted sentence still goes through readback and confirmation', () => {
  const { flow, saved } = meeting();
  const labels = languages['hi-IN'].labels;
  const rebuilt = rebuild(sentence, { ok: true, ...good }, labels);
  assert.equal(rebuilt, 'Sunita pachaas बचत');
  assert.match(flow.heard(rebuilt), /9400/);
  assert.equal(flow.phase, 'confirm');
  assert.equal(saved().entries.length, 0);
  flow.heard('हाँ');
  assert.deepEqual(saved().entries[0].values, { saving: 50 });
});

test('the browser re-checks every span and refuses anything not heard', () => {
  const labels = languages['hi-IN'].labels;
  for (const reply of [
    null,
    { ok: false, reason: 'unclear' },
    { ok: true, member: '', parts: [{ kind: 'saving', amount: 'pachaas' }] },
    { ok: true, member: 'Sunita', parts: [] },
    { ok: true, member: 'Sunita', parts: [{ kind: 'saving', amount: '500' }] },
    { ok: true, member: 'Geeta', parts: [{ kind: 'saving', amount: 'pachaas' }] },
    { ok: true, member: 'Sunita', parts: [{ kind: 'saving', amount: '' }] },
    { ok: true, member: 'Sunita', parts: [{ kind: 'bonus', amount: 'pachaas' }] },
    { ok: true, member: 'Sunita', parts: [{ kind: 'saving', amount: 'pachaas' }, { kind: 'saving', amount: 'aaj' }] },
  ]) {
    assert.equal(rebuild(sentence, reply, labels), null, JSON.stringify(reply));
  }
  // Even a span that was heard cannot become a wrong number: the rules read it themselves.
  const { flow, saved } = meeting();
  const odd = rebuild(sentence, { ok: true, member: 'Sunita', parts: [{ kind: 'saving', amount: 'aaj' }] }, labels);
  flow.heard(odd);
  assert.notEqual(flow.phase, 'confirm');
  flow.heard('हाँ');
  assert.equal(saved().entries.length, 0);
  // Works across languages: the kind word is the app's own label for the chosen language.
  assert.equal(rebuild('சுனிதா இன்று 50 ரூபாய் கொடுத்தார்', { ok: true, member: 'சுனிதா', parts: [{ kind: 'saving', amount: '50' }] },
    languages['ta-IN'].labels), 'சுனிதா 50 சேமிப்பு');
});
