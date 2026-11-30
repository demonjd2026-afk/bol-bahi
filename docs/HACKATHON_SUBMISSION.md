# Hackathon preparation

## Round 2 requirements, read from the participant dashboard on 30 November 2026

Source: the logged-in [Build for Bharat dashboard](https://hackos.scaler.com/wispr/dashboard.html), Round 2 section, build requirements and questions.

- **Brief.** Build a working voice-first prototype for India. One core flow that works end to end, where the main task is done by speaking. There is no common problem statement. Pick one of five themes: public infrastructure and civic services, healthcare access, inclusive education, livelihoods and small business, or everyday access for all.
- **Deadline.** 30 November, 11:59 pm IST. One submission per team, and it is final once verified. Shortlist on 2 December. Finale on campus on 13 December.
- **Scoring.** The dashboard states the final score as 90% build and 10% Round 1. It does not publish a detailed rubric. Its guidance is to judge the idea (real, frequent problem that voice improves), design it voice-first, build a working prototype and test it with real users.

| Deliverable | Dashboard rule | Status |
| --- | --- | --- |
| Code on GitHub | Public repository | Public |
| | `docker-compose.yml` that starts the app with one command | Done, verified with `docker compose up` |
| | A port in `docker-compose.yml` that shows the app, not a default server page | Done, port 8080 |
| | Starts and shows its main screen with no secret keys and no `.env` file | Done, the app uses no keys |
| | `.env.example` with placeholder values if environment variables are used | Done, optional `PORT` and `HOST` only |
| | About 300 lines or more of your own code, written during the hackathon | Done |
| Demo video | YouTube, public or unlisted, 3 minutes or less, showing the product working. Vimeo and Drive links are rejected. | To do |
| Pitch deck | PDF, at most 30 pages and 10 MB. Only the text is read. Cover problem and solution, who it is for and how many, dependencies with their cost or availability risks, and the launch plan. | To do |
| Live link | Optional small bonus. Public URL showing the same prototype, reachable during evaluation. | Optional, not published |

The repository must stay public until Round 2 results, and until Round 3 ends if shortlisted. Suggested theme for Bol Bahi: **livelihoods and small business**.

## Deck inputs that are true of this build

- **Dependencies.** The browser's Web Speech API for listening and speaking, which on Chrome may use Google's online speech service. No paid API, model or key. Risks: recognition needs a connection on most devices, language and voice coverage varies by device, and the provider can change behavior without notice. Mitigation: the parser and ledger are independent of the speech source, the typed path uses the same rules, and the [voice evaluation](VOICE_EVALUATION.md) can score any replacement engine on the same cases.
- **Optional dependency.** A language model provider (OpenAI, Gemini or Anthropic) for sentences the rules cannot read, used only when `BOLBAHI_API_KEY` is set. Risks: per-call cost, latency and outages. Mitigation: it is off by default, capped at 600 calls a day, times out after 8 seconds, and the app falls back to asking the member to repeat.
- **Evidence.** 58 automated tests and 49 evaluation utterances across six languages, plus a simulated recognition-error run. No audio accuracy, pilot or adoption results exist yet, so claim none.

## Positioning

“Apna paisa. Apna hisaab. Apni awaaz.” A woman who hands over ₹50 should be able to tell whether her own savings went up by ₹50. Bol Bahi reads the proposed entry and new balance aloud, waits for her response, and lets the room catch and correct mistakes immediately.

LokOS already digitizes SHG records, meetings, savings, loans and repayments. Bol Bahi explores a complementary member-facing layer for spoken verification and a group cash count. It has no LokOS integration. [Ministry of Rural Development overview](https://www.pib.gov.in/FactsheetDetails.aspx?ModuleId=16&NoteId=150688&id=150688&lang=1&reg=1) · [LokOS](https://lokos.dord.gov.in/home)

Proposed first pilot: three months, 20 groups in one block, roughly 250 women. Measure whether at least 8 in 10 can state their balance within ₹100 and whether at least 9 in 10 meetings reconcile cash. Record baseline, failed recognition turns, correction frequency and dropout by group. These are targets, with no pilot results or adoption claimed.

The static demo has no app-server or paid API dependency. Scaling to real financial records would require consent, security and recovery controls, field-tested recognition, and confirmed data export/interoperability needs. Browser voice availability and data processing depend on the platform.

## Voice and AI evidence

Wispr Flow can dictate a development prompt or enter a fictional utterance into the demo field. Document actual use. For the app’s native voice path, compare browser speech with local Whisper and OpenAI transcription before making an accuracy claim. The [voice evaluation guide](VOICE_EVALUATION.md) defines exact member, amount and clarification checks and separates synthetic evidence from microphone tests.

## Judge questions

- **Why voice?** The participant hears her own money and can correct it during the same meeting.
- **What if speech is wrong?** Uncertain names and amounts prompt a clarification. Readback precedes the final approval. Cash count provides a separate check.
- **Who approved the loan?** The prototype records the meeting’s verbal cue after the leader runs a group check. It has no identity or quorum verification and moves no funds.
- **What happens on bad connectivity?** Typed demonstration remains available. Browser speech, Hindi playback and device support must be checked separately.
- **What is the deployment path?** `docker compose up` anywhere, or serve the static `dist/` build from any HTTPS host. Use fictional records only.
