# Project status

**30 November 2026 IST · Round 2 build on branch `round2-docker-languages`. Real-device voice rehearsal pending.**

The two-screen flow is unchanged, with five fictional members. One tap starts the spoken guide. By voice, a group can run roll call, record savings and repayments, approve a loan, reverse the last entry, reconcile the cash count and close the meeting. A member can hear her own balance on Home after a privacy prompt. Local records survive refresh.

## What this iteration added

- **Runs with one command.** `docker compose up` builds and serves the app on port 8080 with no keys and no `.env` file. A dependency-free Node server replaced the Python one. The container build and start were run and the main screen loaded from it.
- **Six languages.** Telugu, Tamil, Kannada and Malayalam join Hindi and Bengali, each with spoken prompts, screen text, member names and a number vocabulary. Odia was built and then removed, because Google's published speech-to-text language list, which Chrome's recognizer follows, has no Odia entry. See the [language guide](LANGUAGES.md).
- **Works on any address.** Opened over plain HTTP on a non-localhost address, the app previously could not start a meeting, because the browser withholds Web Locks and `crypto.randomUUID` there. Both now have fallbacks, so the typed path works everywhere. The microphone itself still needs HTTPS or localhost, and the app says so.
- **Clearer screen.** Home shows the six languages as buttons, and the header names the product and the language count. The entry waiting for a spoken yes appears as a card with the member, amounts and new balances. A device with no voice for a language now keeps listening and shows replies on screen.
- **Optional AI assist.** With `BOLBAHI_API_KEY` set, a model helps read sentences the rules cannot, under strict checks. A progress strip shows the meeting stage, a saved entry shows a green card, and the footer shows whether the assist is on. `render.yaml` deploys the app to Render.
- **Parser fixes.** Bengali `নয়` now reads as nine. Zero-width joiners and older Malayalam spellings from speech engines no longer split or hide words. Digits in every supported script are read.
- **More checks.** [58 automated tests and 49 evaluation utterances](TEST_REPORT.md) pass, including a whole meeting in each language and a test that no word carries two meanings across languages.

## Still open

1. Rehearse the [demo](DEMO_SCRIPT.md) on a real Android phone with the microphone, in Hindi and at least one new language. Check that the device has a voice for each language shown.
2. Have native speakers review the four new languages. They were written for the prototype and verified only by automated tests.
3. Measure the AI assist. It answers on the deployed app with a Claude key, but its accuracy has not been measured.
4. Record the demo video, write the pitch deck and submit on the dashboard. See the [submission brief](HACKATHON_SUBMISSION.md).
4. Optional: publish the static build to an HTTPS host for the live link.

The [known limitations](KNOWN_LIMITATIONS.md) and [decisions](DECISIONS.md) document the scope.
