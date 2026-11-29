# Bol Bahi · बोल बही

**Apna paisa. Apna hisaab. Apni awaaz.**

Bol Bahi is a voice-first ledger in Hindi and Bengali for self-help groups. A member can hear a proposed entry and her new balance before confirming. The group can correct entries and check whether the deposits on record match the cash it counted. The demo starts with five fictional members.

## Run from a fresh checkout

1. Install [Node.js 22 or later](https://nodejs.org/en/download) and [Python 3](https://www.python.org/downloads/). Install Git if you plan to clone the repo. Use a recent Chrome browser for the live microphone.
2. Clone the repository if you have access. If you already downloaded or extracted the project, open a terminal in the folder that contains `package.json` and skip the clone step.

   ```sh
   git clone https://github.com/demonjd2026-afk/bol-bahi.git
   cd bol-bahi
   ```

3. Start the local server. Leave this terminal running while you use the app. There are no packages to install or API keys to configure.

   **macOS or Linux**

   ```sh
   npm start
   ```

   **Windows**

   ```powershell
   py -3 -m http.server 8000 --bind 127.0.0.1
   ```

   If `py` is unavailable on Windows, use `python` in its place and omit `-3`. If `npm start` cannot find Python on macOS or Linux, check that `python3 --version` works in the same terminal.

4. Open [http://127.0.0.1:8000/](http://127.0.0.1:8000/) in your browser. To stop the server, press **Ctrl+C** in the terminal.

If port 8000 is in use, run `python3 -m http.server 8001 --bind 127.0.0.1` or the Windows equivalent and open [port 8001](http://127.0.0.1:8001/).

## Try a complete meeting

In a fresh browser profile, open **Type a demo command** for the quickest run. Use the suggested buttons or type the commands below. For live voice, choose **हिन्दी** or **বাংলা**, tap the mic once, allow microphone access, and wait for the greeting. Speak one command at a time. Enable a system voice for the selected language. The walkthrough below uses Hindi or Roman Hindi. Browser speech recognition may use the browser provider’s online service.

| Say or type | What to expect |
| --- | --- |
| `Meeting shuru` | Start roll call. Reply `Haazir` as each name is called, or wait five seconds to let the app mark the member absent. |
| `Sunita, pachaas rupaye bachat, do sau kist` | Read back ₹50 in savings and a ₹200 repayment. |
| `Haan` | Save the entry. Sunita’s savings become ₹9,400 and her loan balance becomes ₹1,800. |
| `Meeting khatam` | Hear expected deposits of ₹250 and start the cash count. |
| `200`, then `Haan` | Confirm the counted amount and surface a ₹50 shortfall. |
| `250`, then `Haan` | Confirm the recount and close with a matched receipt. |

On Home, ask `Mera hisaab batao, Sunita`. Move somewhere private or connect earphones and say `Niji` to hear the balance. The [full demo script](docs/DEMO_SCRIPT.md) also covers group loan approval and corrections.

For Bengali, start with **বৈঠক শুরু**, answer **হাজির**, then say **সুনীতা, পঞ্চাশ টাকা সঞ্চয়, দুশো টাকা কিস্তি** and **হ্যাঁ**. Say **বৈঠক শেষ** to count the cash. Say **मदद** or **সাহায্য** to hear the current instruction, **घर चलो** or **বাড়ি চলো** to return home, and **माइक बंद** or **মাইক বন্ধ** to stop listening. Changing the language clears any unconfirmed proposal and keeps saved entries.

Saved data stays in the current browser profile and origin, including the port. Use a fresh profile for the original fictional figures. See [known limitations](docs/KNOWN_LIMITATIONS.md) for device and privacy constraints.

## Test and build

From the project folder, use a second terminal for these commands if the dev server is still running.

```sh
npm test
npm run eval:voice
npm run build
```

The voice evaluation scores synthetic reference text by default. It can also compare transcripts from speech providers against the same cases. See the [voice evaluation guide](docs/VOICE_EVALUATION.md).

The build writes deployable static files to `dist/`. With the dev server stopped, preview the build with:

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

On Windows, replace `python3` with `py -3`. To demo on a phone, serve `dist/` from an approved HTTPS host and open that URL on the phone. The loopback address points to the device running the browser. Serve `.mjs` files with a JavaScript MIME type.

## Voice and AI options

- **Available today:** Built-in browser speech and typed demo input. If you have Wispr Flow installed, you can dictate into the demo command field and press **Send**. Flow can also be used to dictate a development prompt or demo notes. [Wispr Flow setup](https://docs.wisprflow.ai/articles/3152211871-setup-guide)
- **Candidate speech upgrades:** Benchmark local Whisper through `whisper.cpp` and managed OpenAI transcription on the same fictional clips. OpenAI recommends `gpt-transcribe` for completed recordings and `gpt-live-transcribe` for live microphone audio. [Local Whisper](https://github.com/ggml-org/whisper.cpp) · [OpenAI transcription guide](https://developers.openai.com/api/docs/guides/transcription)
- **Candidate language upgrade:** Try an OpenAI model with Structured Outputs for phrasing the current parser cannot resolve. Let it suggest fields or a clarification, with the existing ledger checking every name, amount and confirmation. See the [evaluation and integration plan](docs/VOICE_EVALUATION.md).

[Product spec](docs/PRODUCT_SPEC.md) · [Project status](docs/PROJECT_STATUS.md) · [Competition brief](docs/HACKATHON_SUBMISSION.md)
