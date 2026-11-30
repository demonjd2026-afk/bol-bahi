import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as wait } from 'node:timers/promises';
import { Voice } from '../src/voice.mjs';

const final = transcript => ({ resultIndex: 0, results: [Object.assign(
  [{ transcript, confidence: 0.9 }], { isFinal: true },
)] });

function setup(delays = { start: 100, stop: 100, restart: 0, echo: 0 }) {
  const sessions = [];
  const playbacks = [];
  const states = [];
  const errors = [];
  const heard = [];
  class Recognition {
    constructor() { sessions.push(this); }
    start() {}
    abort() { this.aborted = true; }
  }
  class Utterance {
    constructor(text) { this.text = text; }
  }
  const voice = new Voice({
    status: value => states.push(value),
    heard: value => heard.push(value),
    partial: () => {},
    error: (...details) => errors.push(details),
  }, {
    SpeechRecognition: Recognition,
    SpeechSynthesisUtterance: Utterance,
    speechSynthesis: {
      getVoices: () => [{ lang: 'hi-IN', name: 'Lekha' }],
      speak: value => playbacks.push(value),
      cancel: () => {},
    },
  }, delays);
  return { voice, sessions, playbacks, states, heard, errors };
}

test('speech stops recognition, ignores duplicate and stale results, then rearms', async () => {
  const { voice, sessions, playbacks, heard } = setup();
  voice.start();
  const first = sessions[0];
  assert.equal(first.lang, 'hi-IN');
  first.onstart();
  first.onresult(final('मीटिंग शुरू'));
  first.onresult(final('मीटिंग शुरू'));
  voice.speak('सही है?', () => {});
  assert.equal(first.aborted, true);
  assert.equal(playbacks.length, 0);
  first.onresult(final('हाँ'));
  first.onend();
  assert.equal(playbacks[0].voice.name, 'Lekha');
  assert.equal(sessions.length, 1);
  playbacks[0].onend();
  await wait(10);
  const second = sessions[1];
  second.onstart();
  first.onresult(final('हाँ'));
  assert.deepEqual(heard, ['मीटिंग शुरू']);
  second.onresult(final('हाँ'));
  assert.deepEqual(heard, ['मीटिंग शुरू', 'हाँ']);
  voice.stop();
  second.onend();
});

test('failed playback disarms live listening before a reply can authorize anything', () => {
  const { voice, sessions, playbacks, states, errors } = setup();
  voice.start();
  sessions[0].onstart();
  voice.speak('सब मंज़ूर?', () => assert.fail('Playback did not succeed'));
  sessions[0].onend();
  playbacks[0].onerror();
  assert.equal(voice.enabled, false);
  assert.equal(states.at(-1), 'off');
  assert.equal(errors[0][1], true);
  assert.equal(sessions.length, 1);
});

test('permission denial and a missing recognition end fail safely', async () => {
  const { voice, sessions, playbacks, states, errors } = setup({ start: 100, stop: 5, restart: 0, echo: 0 });
  voice.start();
  sessions[0].onerror({ error: 'not-allowed' });
  assert.match(errors[0][0], /permission|Allow/);
  sessions[0].onend();
  voice.start();
  sessions[1].onstart();
  voice.speak('सही है?', () => assert.fail('Recognition never ended'));
  await wait(20);
  assert.equal(states.at(-1), 'off');
  assert.equal(playbacks.length, 0);
  assert.equal(voice.enabled, false);
  voice.start();
  assert.equal(sessions.length, 2);
  sessions[1].onend();
});

test('normal recognition interruption reconnects without another tap', async () => {
  const { voice, sessions } = setup();
  voice.start();
  sessions[0].onstart();
  sessions[0].onerror({ error: 'no-speech' });
  sessions[0].onend();
  await wait(10);
  assert.equal(sessions.length, 2);
  voice.stop();
  sessions[1].onend();
});

test('selected language is used for the spoken greeting and both recognition sessions', async () => {
  const { voice, sessions, playbacks, heard } = setup();
  voice.locale = 'bn-IN';
  // Simulate a browser with a Bengali voice alongside the default Hindi one.
  voice.synthesis.getVoices = () => [{ lang: 'hi-IN', name: 'Lekha' }, { lang: 'bn-IN', name: 'Bengali' }];
  voice.start('নমস্কার।');
  const introductorySession = sessions[0];
  assert.equal(introductorySession.lang, 'bn-IN');
  introductorySession.onstart();
  introductorySession.onresult(final('হ্যাঁ'));
  assert.deepEqual(heard, []);
  assert.equal(playbacks.length, 0);
  introductorySession.onend();
  assert.equal(playbacks[0].lang, 'bn-IN');
  assert.equal(playbacks[0].voice.name, 'Bengali');
  playbacks[0].onend();
  await wait(10);
  const liveSession = sessions[1];
  assert.equal(liveSession.lang, 'bn-IN');
  liveSession.onstart();
  liveSession.onresult(final('বৈঠক শুরু'));
  assert.deepEqual(heard, ['বৈঠক শুরু']);
  voice.stop();
  liveSession.onend();
});

test('a language with no installed voice keeps the mic working and warns once', async () => {
  const { voice, sessions, playbacks, states, errors } = setup({ start: 100, stop: 100, restart: 0, echo: 0, read: 5 });
  voice.locale = 'te-IN';
  voice.messages = { voiceMissing: 'no Telugu voice', recognitionMissing: 'no Telugu recognition' };
  voice.start();
  sessions[0].onstart();
  let done = 0;
  voice.speak('సమావేశం ప్రారంభం', () => { done++; });
  sessions[0].onend();
  assert.equal(playbacks.length, 0);
  assert.equal(states.at(-1), 'speaking');
  assert.deepEqual(errors, [['no Telugu voice', false, true]]);
  await wait(20);
  assert.equal(done, 1);
  assert.equal(voice.enabled, true);
  assert.equal(sessions.length, 2);
  assert.equal(sessions[1].lang, 'te-IN');
  sessions[1].onstart();
  voice.speak('రెండవ జవాబు', () => { done++; });
  sessions[1].onend();
  await wait(20);
  assert.equal(done, 2);
  assert.equal(errors.length, 1);
  voice.stop();
});

test('in typed mode a missing voice is reported without delay', () => {
  const { voice, errors } = setup();
  voice.locale = 'ta-IN';
  voice.messages = { voiceMissing: 'no Tamil voice', recognitionMissing: '' };
  let done = false;
  voice.speak('வணக்கம்', () => { done = true; });
  assert.equal(done, true);
  assert.deepEqual(errors, [['no Tamil voice']]);
});
