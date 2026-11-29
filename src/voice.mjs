const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;
const synthesis = window.speechSynthesis;
const hindiVoices = () => synthesis?.getVoices().filter(voice => /^hi(?:[-_]|$)/i.test(voice.lang)) ?? [];

export class Voice {
  constructor({ status, heard, partial, error }) {
    this.status = status;
    this.heard = heard;
    this.partial = partial;
    this.error = error;
    this.enabled = false;
    this.speaking = false;
    this.recognition = null;
    this.done = null;
    this.voiceTimer = null;
    this.listenTimer = null;
    // Some browsers only load the voice list after the initial call.
    hindiVoices();
  }

  get supported() {
    return Boolean(Recognition);
  }

  start() {
    this.enabled = true;
    this.listen();
  }

  abortRecognition() {
    clearTimeout(this.listenTimer);
    const recognition = this.recognition;
    if (recognition && !recognition.stopping) {
      recognition.stopping = true;
      recognition.abort();
    }
  }

  stop() {
    this.enabled = false;
    this.abortRecognition();
    this.cancelSpeech();
    this.status('off');
  }

  cancelSpeech() {
    const wasSpeaking = this.speaking;
    this.done = null;
    this.speaking = false;
    this.startSpeech = null;
    clearTimeout(this.voiceTimer);
    if (wasSpeaking) synthesis?.cancel();
  }

  speak(text, after) {
    this.abortRecognition();
    this.cancelSpeech();
    this.speaking = true;
    this.status('speaking');
    // Wait for the recognition end event before playing the prompt on speaker.
    this.startSpeech = () => {
      this.startSpeech = null;
      const complete = () => {
        if (this.done !== complete) return;
        this.done = null;
        this.speaking = false;
        clearTimeout(this.voiceTimer);
        this.status(this.enabled ? 'starting' : 'off');
        after();
        this.listen();
      };
      this.done = complete;

      const voices = hindiVoices();
      if (!synthesis || !window.SpeechSynthesisUtterance ||
          (!voices.length && synthesis.getVoices().length)) {
        this.error('Hindi audio is unavailable. Enable a Hindi system voice to hear prompts.');
        this.voiceTimer = setTimeout(complete, 0);
        return;
      }

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'hi-IN';
      utterance.rate = 0.8;
      utterance.voice = voices.find(voice => /female|lekha|swara|kalpana|google hindi/i.test(voice.name))
        ?? voices.find(voice => voice.lang.toLowerCase() === 'hi-in') ?? voices[0] ?? null;
      utterance.onend = complete;
      utterance.onerror = () => {
        if (this.done !== complete) return;
        this.error('Hindi audio could not play. The spoken prompt is shown above.');
        complete();
      };
      this.voiceTimer = setTimeout(() => {
        if (this.done !== complete) return;
        complete();
        synthesis.cancel();
      }, Math.max(10000, text.length * 135));
      synthesis.speak(utterance);
    };
    if (!this.recognition) this.startSpeech();
  }

  listen() {
    if (!this.enabled || this.speaking || this.recognition) return;
    if (!Recognition) {
      this.stop();
      this.error('Speech recognition is unavailable here. Open in Chrome or use a demo command.');
      return;
    }

    const recognition = new Recognition();
    this.recognition = recognition;
    recognition.lang = 'hi-IN';
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    this.status('starting');
    recognition.onstart = () => {
      if (!recognition.stopping) this.status('listening');
    };
    recognition.onresult = event => {
      if (recognition.stopping || !this.enabled || this.speaking) return;
      const result = event.results[event.resultIndex];
      const alternative = result?.[0];
      if (!alternative) return;
      if (result.isFinal) this.heard(alternative.transcript, alternative.confidence);
      else this.partial(alternative.transcript);
    };
    recognition.onnomatch = () => {
      if (!recognition.stopping && this.enabled && !this.speaking) this.heard('');
    };
    recognition.onerror = event => {
      if (recognition.stopping || event.error === 'aborted' || event.error === 'no-speech') return;
      const message = ['not-allowed', 'service-not-allowed'].includes(event.error)
        ? 'Allow microphone access in your browser, then tap the mic.'
        : event.error === 'network'
          ? 'The browser’s speech service is unreachable. Check your connection or use a demo command.'
          : 'The microphone is unavailable. Check your audio settings or use a demo command.';
      this.enabled = false;
      this.status('off');
      this.error(message, true);
    };
    recognition.onend = () => {
      if (this.recognition !== recognition) return;
      this.recognition = null;
      if (this.startSpeech) this.startSpeech();
      else if (this.enabled) {
        this.status('starting');
        this.listenTimer = setTimeout(() => this.listen(), 160);
      }
    };
    try {
      recognition.start();
    } catch {
      this.recognition = null;
      this.stop();
      this.error('The browser could not start the microphone. Tap to retry or use a demo command.', true);
    }
  }
}
