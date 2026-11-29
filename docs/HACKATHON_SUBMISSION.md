# Hackathon preparation

## Verified public information as of 30 November 2026 IST

- **India Runs on Voice**, by Scaler and Wispr Flow, asks for voice-first tools for India. Hindi is allowed. The public page describes using Wispr Flow to build with voice and permits any editor or AI tool. That describes the build process. A mandatory Wispr runtime or API integration could not be verified. [Official theme and FAQ](https://hackos.scaler.com/wispr/)
- **Round 1** is the Idea, Prompt and Impact warm-up. **Round 2** is online and has a common problem statement released 27 November, a Wispr masterclass and a shortlist scheduled for 2 December. The main page says submit by **29 November**, while another official page variant says **30 November**. Treat the cutoff and submission status as unresolved until the participant dashboard confirms them. [Main page](https://hackos.scaler.com/wispr/) · [Official variant](https://hackos.scaler.com/wispr/?trk=public_profile__reactions-text)
- **Round 3** is an on-campus build and demonstration for shortlisted teams, scheduled for 13 December, with Wispr leadership, founders and investors. Individual judging weights, scoring, the Round 2 problem text, required files or links, Flow-usage proof, verification of the team’s standing and finale pitch duration were unavailable publicly. The FAQ says requirements and criteria are provided per round. [Official rounds and FAQ](https://hackos.scaler.com/wispr/)

Before any submission, verify in the logged-in dashboard whether Bol Bahi fits the common prompt, the actual deadline in IST, what artifacts or Flow evidence are required and which team edition is eligible. Claim only Flow use that actually happened. This document is a preparation brief and the project remains local.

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
- **What is the deployment path?** Serve the reproducible static build over HTTPS once publication is authorized. Use fictional records only.
