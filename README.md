# Bol Bahi · बोल बही

**Apna paisa. Apna hisaab. Apni awaaz.**

Bol Bahi is a voice-first ledger for women's self-help groups. A member says her name and what she paid. The phone reads the entry and her new balance back to her, and saves it only after she says yes. At the end of the meeting the group counts the cash aloud and the app says whether it matches the book.

It works by voice in seven languages: Hindi, Bengali, Telugu, Tamil, Kannada, Malayalam and Odia. The demo starts with five fictional members. There are no API keys, no accounts and no packages to install.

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

1. Pick a language at the top right. The app starts in your phone's language when it is one of the seven.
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

The same meeting in the other six languages is in the [language guide](docs/LANGUAGES.md).

No microphone? Open **Type a demo command** and use the suggested buttons. Typed commands go through exactly the same checks as speech. If you use Wispr Flow, dictate into that field and press **Send**.

The microphone needs HTTPS or `localhost`. Speech recognition and spoken replies come from the browser and the device, so they need a recent Chrome and an installed voice for the chosen language. Chrome may send audio to its online speech service.

## Why it is safe to trust with money

- Speech only proposes an entry. A rule-based parser reads the name, the amount and the type. No AI model calculates or writes a balance.
- Nothing is saved until the member hears the readback and confirms. A loan needs the leader's approval word.
- An unclear name or amount leads to a question, never a guess. Two amounts, an unknown number word or low recognition confidence are refused.
- Large savings, repayments above the loan and exact repeats need an extra spoken confirmation.
- Corrections keep the original entry and add a linked reversal.
- Balances stay off the shared screen on Home and are spoken only after a privacy prompt.

## Test and evaluate

```sh
npm test            # 50 tests: ledger, parser, storage, speech events, server, all seven languages
npm run eval:voice  # 58 fixed utterances scored for exact member, amount and next step
npm run eval:noise  # the same utterances with simulated recognition errors
npm run build       # writes the static app to dist/
```

`npm run eval:voice` and `npm run eval:noise` score text. They do not test audio or a speech provider. It can also score transcripts from any speech engine against the same cases. See the [voice evaluation guide](docs/VOICE_EVALUATION.md) and the [test report](docs/TEST_REPORT.md).

## How it is built

- `index.html`, `src/styles.css`, `src/app.mjs`: the two screens, Home and Meeting.
- `src/voice.mjs`: browser speech recognition and spoken replies, with safe handover between the two.
- `src/words.mjs`: turns speech in any of the seven languages into names, amounts and commands.
- `src/ledger.mjs`: the conversation and every accounting rule.
- `src/languages.mjs`, `src/interface.mjs`, `src/bengali.mjs`, `src/locales/`: prompts, screen text and vocabulary for each language.
- `src/storage.mjs`: validated local storage that refuses stale or damaged data.
- `server.mjs`, `Dockerfile`, `docker-compose.yml`: a small dependency-free server on port 8080.

Records stay in the browser on the device. Use fictional data only. See [known limitations](docs/KNOWN_LIMITATIONS.md).

[Product spec](docs/PRODUCT_SPEC.md) · [Architecture](docs/ARCHITECTURE.md) · [Voice flow](docs/VOICE_FLOW.md) · [Languages](docs/LANGUAGES.md) · [Project status](docs/PROJECT_STATUS.md) · [Competition brief](docs/HACKATHON_SUBMISSION.md)
