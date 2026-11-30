# Bol Bahi · बोल बही

[![Watch the Bol Bahi demo on YouTube](docs/demo-thumbnail.jpg)](https://youtu.be/qQlklw-Zp_Q)

<p align="center"><b><a href="https://youtu.be/qQlklw-Zp_Q">▶ Watch the demo (2:41)</a> · <a href="https://bol-bahi-kf5q.onrender.com/">Try the live app</a> · <a href="docs/Bol-Bahi-Pitch-Deck.pdf">Read the pitch deck</a></b></p>

[![Demo video](https://img.shields.io/badge/demo-YouTube-ff0000.svg?logo=youtube&logoColor=white)](https://youtu.be/qQlklw-Zp_Q)
[![Live app](https://img.shields.io/badge/live-bol--bahi--kf5q.onrender.com-c23b5a.svg)](https://bol-bahi-kf5q.onrender.com/)
![Tests](https://img.shields.io/badge/tests-58%20passing-1f8a70.svg)
![Languages](https://img.shields.io/badge/languages-6%20Indian-7a4bd1.svg)
![Dependencies](https://img.shields.io/badge/dependencies-0-2d6fd1.svg)
![Node](https://img.shields.io/badge/node-22%2B-3c873a.svg?logo=nodedotjs&logoColor=white)
![Docker](https://img.shields.io/badge/run-docker%20compose%20up-d1731f.svg?logo=docker&logoColor=white)

**Apna paisa. Apna hisaab. Apni awaaz.** My money. My account. My voice.

Bol Bahi is a voice-first ledger for women's self-help groups. A member says her name and what she paid. The phone reads the entry and her new balance back to her, and saves it only after she says yes. At the end of the meeting the group counts the cash aloud and the app says whether it matches the book.

It works by voice in six languages: Hindi, Bengali, Telugu, Tamil, Kannada and Malayalam, with more planned. The demo starts with five fictional members. It needs no API key, no account and no packages. An optional AI assist can be switched on with one key.

Built for **Build for Bharat**, the Scaler × Wispr Flow AI voice hackathon. Theme: livelihoods and small business.

## At a glance

| | |
| --- | --- |
| **Problem** | About 10 crore women save through self-help groups. Someone else writes each payment in the register, and a member who cannot read it has to take the entry on trust. |
| **Solution** | One shared phone at the meeting. She speaks her entry, hears it read back with her new balances, and confirms by voice. |
| **Who it is for** | Group members first; meeting leaders and bookkeepers; state livelihoods missions, federations and NGOs as partners. |
| **Voice** | Every step of the meeting can be done by speaking. A typed path exists for testing and goes through the same checks. |
| **Demo video** | https://youtu.be/qQlklw-Zp_Q (2:41). The screen is the live app; the voices are synthesised for the recording. |
| **Live app** | https://bol-bahi-kf5q.onrender.com/ (free hosting, so the first load can take up to a minute) |
| **Run it** | `docker compose up`, then open http://localhost:8080/ |
| **Pitch deck** | [docs/Bol-Bahi-Pitch-Deck.pdf](docs/Bol-Bahi-Pitch-Deck.pdf) |

## Contents

- [Run it with Docker](#run-it-with-docker)
- [Run it without Docker](#run-it-without-docker)
- [Try a complete meeting by voice](#try-a-complete-meeting-by-voice)
- [Architecture](#architecture)
- [Why it is safe to trust with money](#why-it-is-safe-to-trust-with-money)
- [Optional AI assist](#optional-ai-assist)
- [Deploy to Render](#deploy-to-render)
- [Security](#security)
- [Test and evaluate](#test-and-evaluate)
- [What is not done yet](#what-is-not-done-yet)
- [Team](#team)

## Run it with Docker

```sh
git clone https://github.com/demonjd2026-afk/bol-bahi.git
cd bol-bahi
docker compose up
```

Open **http://localhost:8080/** in Chrome. That is the whole setup. No `.env` file is needed. Stop it with **Ctrl+C**.

## Run it without Docker

You need [Node.js 22 or later](https://nodejs.org/en/download). Nothing else.

```sh
npm start
```

Then open **http://localhost:8080/**. To use another port, run `PORT=3000 npm start`.

## Try a complete meeting by voice

1. Pick a language at the top right. The app starts in your phone's language when it is one of the six.
2. Tap the microphone once and allow access. Wait for the greeting, then speak one command at a time.
3. Follow the **What to say** card. It always shows the phrases for the current step in the chosen language.

| Step | Hindi | What happens |
| --- | --- | --- |
| Start | `मीटिंग शुरू` | Roll call begins. Answer `हाज़िर` for each name, or wait five seconds to mark her absent. |
| Deposit | `सुनीता, पचास रुपये बचत, दो सौ किस्त` | The app reads back ₹50 savings and a ₹200 repayment with the new balances. |
| Confirm | `हाँ` | The entry is saved. Savings become ₹9,400 and the loan ₹1,800. |
| Loan | `गीता को पाँच हज़ार कर्ज़`, then `मंज़ूर` | The group agrees, the leader approves, and the loan is recorded. |
| Correct | `पिछला गलत है` | The last entry is reversed and kept in the history. |
| Close | `मीटिंग ख़त्म`, then `200`, then `हाँ` | The app reports a ₹50 shortfall. Say `250` and `हाँ` to close with a matched count. |
| Balance | `मेरा हिसाब बताओ, सुनीता`, then `निजी` | On Home, a member hears her own balance after a privacy prompt. |

The same meeting in all six languages is in the [language guide](docs/LANGUAGES.md).

No microphone? Open **Type a demo command** and use the suggested buttons. Typed commands go through exactly the same checks as speech. If you use Wispr Flow, dictate into that field and press **Send**.

The microphone needs HTTPS or `localhost`. Speech recognition and spoken replies come from the browser and the device, so they need a recent Chrome and an installed voice for the chosen language. Chrome may send audio to its online speech service.

## Architecture

![Bol Bahi architecture: listen, read the words, propose and check, save; with the readback loop, the server and the optional AI assist](docs/architecture.png)

| Stage | Files | What it does |
| --- | --- | --- |
| Listen and speak | `src/voice.mjs` | Browser speech recognition and spoken replies, with a safe handover so the phone never listens to itself. |
| Read the words | `src/words.mjs`, `src/languages.mjs`, `src/interface.mjs`, `src/bengali.mjs`, `src/locales/` | Turns speech in any of the six languages into names, amounts and commands. Rules only, no model. |
| Propose and check | `src/ledger.mjs` | The meeting conversation and every accounting rule: readback, confirmation, loan approval, corrections, cash count. |
| Save | `src/storage.mjs` | Validated local storage that refuses stale or damaged data. |
| Screen | `index.html`, `src/styles.css`, `src/app.mjs` | Two screens, Home and Meeting, with the card that shows the entry waiting for her yes. |
| Server | `server.mjs`, `Dockerfile`, `docker-compose.yml`, `render.yaml` | A small server with no packages on port 8080. |
| Optional AI assist | `assist.mjs`, `src/assist.mjs` | Server side and browser side of the assist, each checking the model's reply against what was said. |

More detail is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/VOICE_FLOW.md](docs/VOICE_FLOW.md).

## Why it is safe to trust with money

- Speech only proposes an entry. A rule-based parser reads the name, the amount and the type. No AI model calculates or writes a balance.
- Nothing is saved until the member hears the readback and confirms. A loan needs the leader's approval word.
- An unclear name or amount leads to a question, never a guess. Two amounts, an unknown number word or low recognition confidence are refused.
- Large savings, repayments above the loan and exact repeats need an extra spoken confirmation.
- Corrections keep the original entry and add a linked reversal.
- Balances stay off the shared screen on Home and are spoken only after a privacy prompt.

## Optional AI assist

The built-in rules read most entries on their own. For a sentence they cannot read, such as `Sunita ne aaj pachaas diye bachat mein`, the app can ask a language model for help when a key is configured.

- The model only points at words in the sentence: which words name the member, which give the amount, and whether it is savings, a repayment or a loan. It never returns a number, a balance or a decision.
- The server and the browser both check that every word it points at was really in the sentence. The usual rules then read the name and the amount themselves.
- The entry still gets the spoken readback and needs a spoken yes. The card says when AI helped.
- The footer shows **AI assist: on** or **AI assist: key not set**. Without a key nothing is sent anywhere and the app works as before.

To switch it on locally, copy `.env.example` to `.env` and set `BOLBAHI_API_KEY`. OpenAI, Gemini and Anthropic keys are recognised from the key itself. Set `BOLBAHI_LLM_PROVIDER` or `BOLBAHI_LLM_MODEL` to override. When it is on, the text of an unclear sentence is sent to that provider. Use fictional data.

## Deploy to Render

1. In Render choose **New → Blueprint** and pick this repository. `render.yaml` builds the Dockerfile.
2. When Render asks for `BOLBAHI_API_KEY`, paste the key there. It is stored by Render and never enters the repository.
3. Open the service URL. Render serves it over HTTPS, so the microphone works.

The free plan sleeps when idle, so the first visit after a pause can take a while.

## Security

- No third-party packages, in the browser or on the server, so there is nothing for `npm audit` to flag.
- The API key lives only in a server environment variable. It is never sent to the browser, logged or returned in an error.
- The assist endpoint accepts only small JSON posts from the app's own pages, limits each caller to 12 requests a minute and all callers to 600 a day, and gives up on the provider after 8 seconds.
- Strict content security policy, no inline scripts, no cookies, no user accounts. Files outside the app folder and dotfiles are never served.

## Test and evaluate

```sh
npm test            # 58 tests: ledger, parser, storage, speech events, server, AI assist, all six languages
npm run eval:voice  # 49 fixed utterances scored for exact member, amount and next step
npm run eval:noise  # the same utterances with simulated recognition errors
npm run build       # writes the static app to dist/
```

`npm run eval:voice` and `npm run eval:noise` score text. They do not test audio or a speech provider. It can also score transcripts from any speech engine against the same cases. See the [voice evaluation guide](docs/VOICE_EVALUATION.md) and the [test report](docs/TEST_REPORT.md).

## What is not done yet

- No test with recorded or live speech, so no recognition accuracy is quoted.
- The Telugu, Tamil, Kannada and Malayalam text has not been reviewed by native speakers.
- The AI assist answers on the live app with one provider; its accuracy has not been measured.
- No pilot with real groups. More languages are planned as browser speech support allows.

Full list: [known limitations](docs/KNOWN_LIMITATIONS.md).

## Team

- Joydeep Biswas · [LinkedIn](https://www.linkedin.com/in/mr-joydeepbiswas/)
- Shreyansh Gupta · [LinkedIn](https://www.linkedin.com/in/shreyofficial/)
- Jayanth Dolai · [LinkedIn](https://www.linkedin.com/in/jayanth-dolai-7b115213a/)

Records stay in the browser on the device. Use fictional data only. See [known limitations](docs/KNOWN_LIMITATIONS.md).

[Pitch deck (PDF)](docs/Bol-Bahi-Pitch-Deck.pdf) · [Product spec](docs/PRODUCT_SPEC.md) · [Architecture](docs/ARCHITECTURE.md) · [Voice flow](docs/VOICE_FLOW.md) · [Languages](docs/LANGUAGES.md) · [Project status](docs/PROJECT_STATUS.md) · [Competition brief](docs/HACKATHON_SUBMISSION.md)
