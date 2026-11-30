const timings = { start: 12000, stop: 2000, restart: 160, echo: 500, read: 6000 };

export class Voice {
  constructor({ status, heard, partial, error }, browser = window, delays = timings) {
    this.status = status;
    this.heard = heard;
    this.partial = partial;
    this.error = error;
    this.Recognition = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
    this.synthesis = browser.speechSynthesis;
    this.Utterance = browser.SpeechSynthesisUtterance;
    this.delays = delays;
    this.enabled = false;
    this.locale = 'hi-IN';
    // Shown when the device has no voice or recognizer for the chosen language.
    this.messages = {
      voiceMissing: 'हिंदी आवाज़ नहीं चली। Enable a Hindi voice or use the typed demo.',
      recognitionMissing: 'इस ब्राउज़र में हिंदी पहचान उपलब्ध नहीं है। Try the typed demo.',
    };
    this.recognition = null;
    this.reply = null;
    this.restartTimer = null;
    this.synthesis?.getVoices();
  }

  get supported() {
    return Boolean(this.Recognition);
  }

  get speaking() {
    return Boolean(this.reply);
  }

  start(prompt) {
    if (!this.supported || this.recognition?.stalled) {
      this.error(this.supported
        ? 'माइक रुका है। पेज फिर खोलिए। Reload to restart the microphone.'
        : 'इस ब्राउज़र में माइक उपलब्ध नहीं है। Try Chrome or use the typed demo.', true);
      return;
    }
    this.enabled = true;
    this.intro = prompt;
    this.listen();
  }

  stop() {
    this.enabled = false;
    this.intro = null;
    this.cancelReply();
    clearTimeout(this.restartTimer);
    this.abortRecognition();
    this.status('off');
  }

  abortRecognition() {
    const session = this.recognition;
    if (!session || session.stopping) return;
    session.stopping = true;
    clearTimeout(session.timer);
    session.timer = setTimeout(() => {
      session.stalled = true;
      this.stop();
      this.error('माइक बंद होने की पुष्टि नहीं हुई। Reload to restart the microphone.', true);
    }, this.delays.stop);
    try {
      session.api.abort();
    } catch {
      // Keep the timeout active. Playback requires the actual end event.
    }
  }

  cancelReply() {
    const reply = this.reply;
    if (!reply) return;
    this.reply = null;
    clearTimeout(reply.timer);
    if (reply.playing) this.synthesis?.cancel();
  }

  speak(text, after) {
    this.cancelReply();
    clearTimeout(this.restartTimer);
    if (this.recognition?.stalled) {
      after();
      return;
    }
    this.reply = { text, after };
    this.status('speaking');
    if (this.recognition) this.abortRecognition();
    else this.playReply();
  }

  playReply() {
    const reply = this.reply;
    const finish = (message) => {
      if (this.reply !== reply) return;
      this.cancelReply();
      if (message && this.enabled) {
        this.stop();
        this.error(message, true);
        return;
      }
      if (message) this.error(message);
      this.status(this.enabled ? 'starting' : 'off');
      reply.after();
      if (this.enabled) this.restartTimer = setTimeout(() => this.listen(), this.delays.echo);
    };
    const voices = this.synthesis?.getVoices() ?? [];
    const language = this.locale.split('-')[0];
    const matching = voices.filter(voice => voice.lang.toLowerCase().split(/[-_]/)[0] === language);
    const message = this.messages.voiceMissing;
    if (!this.Utterance || !this.synthesis || (voices.length && !matching.length)) {
      // The device cannot speak this language at all. In live mode, say so once and leave
      // the prompt on screen long enough to read before listening again. A voice that
      // exists but fails mid-reply still stops the mic further below.
      if (!this.enabled) {
        finish(message);
        return;
      }
      if (this.silentLocale !== this.locale) {
        this.silentLocale = this.locale;
        this.error(message, false, true);
      }
      reply.timer = setTimeout(() => finish(), Math.min(this.delays.read ?? 6000, 1200 + reply.text.length * 45));
      return;
    }
    this.silentLocale = null;
    const utterance = new this.Utterance(reply.text);
    utterance.lang = this.locale;
    utterance.rate = 0.8;
    const exact = matching.filter(voice => voice.lang.toLowerCase() === this.locale.toLowerCase());
    const candidates = exact.length ? exact : matching;
    utterance.voice = candidates.find(voice => /female|lekha|swara|kalpana|google hindi/i.test(voice.name))
      ?? candidates[0] ?? null;
    utterance.onend = () => {
      reply.playing = false;
      finish();
    };
    utterance.onerror = () => {
      reply.playing = false;
      finish(message);
    };
    reply.playing = true;
    reply.timer = setTimeout(() => finish(message), Math.max(10000, reply.text.length * 145));
    try {
      this.synthesis.speak(utterance);
    } catch {
      finish(message);
    }
  }

  listen() {
    if (!this.enabled || this.reply || this.recognition) return;
    const api = new this.Recognition();
    const session = { api };
    this.recognition = session;
    const current = () => this.recognition === session && !session.stopping && this.enabled && !this.reply;
    api.lang = this.locale;
    api.continuous = true;
    api.interimResults = true;
    api.maxAlternatives = 1;
    this.status('starting');

    const fatal = message => {
      if (!current()) return;
      this.stop();
      this.error(message, true);
    };
    session.timer = setTimeout(() =>
      fatal('माइक शुरू नहीं हुआ। Check microphone permission and tap to retry.'), this.delays.start);
    api.onstart = () => {
      if (!current()) return;
      clearTimeout(session.timer);
      session.started = true;
      if (this.intro) {
        const greeting = this.intro;
        this.intro = null;
        this.speak(greeting, () => {});
        return;
      }
      this.status('listening');
    };
    api.onresult = event => {
      if (!current() || !session.started) return;
      for (let index = event.resultIndex; index < event.results.length && current(); index++) {
        const result = event.results[index];
        if (!result?.[0]) continue;
        if (!result.isFinal) {
          this.partial(result[0].transcript);
        } else if (index > (session.lastFinal ?? -1)) {
          session.lastFinal = index;
          this.heard(result[0].transcript, result[0].confidence);
        }
      }
    };
    api.onnomatch = () => {
      if (current() && session.started) this.heard('');
    };
    api.onerror = event => {
      if (['aborted', 'no-speech'].includes(event.error)) return;
      const message = event.error === 'language-not-supported'
        ? this.messages.recognitionMissing
        : ['not-allowed', 'service-not-allowed'].includes(event.error)
        ? 'माइक की अनुमति दें। Allow the microphone and tap to retry.'
        : event.error === 'network'
          ? 'आवाज़ पहचानने में दिक्कत है। Check the connection or use the typed demo.'
          : 'माइक उपलब्ध नहीं है। Check the device or use the typed demo.';
      fatal(message);
    };
    api.onend = () => {
      if (this.recognition !== session) return;
      clearTimeout(session.timer);
      this.recognition = null;
      if (this.reply) this.playReply();
      else if (this.enabled) {
        if (!session.started) {
          this.enabled = false;
          this.status('off');
          this.error('माइक शुरू नहीं हुआ। Tap to retry or use the typed demo.', true);
          return;
        }
        this.status('starting');
        this.restartTimer = setTimeout(() => this.listen(), this.delays.restart);
      }
    };
    try {
      api.start();
    } catch {
      clearTimeout(session.timer);
      this.recognition = null;
      this.stop();
      this.error('माइक शुरू नहीं हुआ। Tap to retry or use the typed demo.', true);
    }
  }
}
