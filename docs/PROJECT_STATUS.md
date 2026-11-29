# Project status

**30 November 2026 IST · Local hackathon prototype, device rehearsal pending.**

The original two-screen flow is preserved, with five fictional members. Hindi and Bengali screens show microphone state, prompt, transcript, confirmed entries, corrections and receipts. One tap starts the spoken guide. Voice commands repeat the current step, go home and stop the mic. The prototype can do roll call, proposals and explicit confirmations, savings, repayments, group loan approval, reversal, independent cash reconciliation, and Home balance lookup with a private-listening cue. Local records survive refresh. Ledger upgrades retain compatible legacy entries.

This iteration addressed the main software gaps from the [audit](ROADMAP.md). The release gates remain a real handset session with Hindi speech, a participant-dashboard check of the Round 2 prompt and cutoff, and approval before publishing. There is no verified deployment, submission or pilot participation.

The [latest checks](TEST_REPORT.md) passed 22 automated tests and built the static output. The built app was exercised with typed commands at 375 px, including the mismatch, recount, reload and private balance paths. Speech API failure and recovery tests used simulated events.

The [voice evaluator](VOICE_EVALUATION.md) scores the same fictional cases across candidate transcripts. Its nine Hindi and Bengali reference-text cases pass. Comparison with actual Wispr Flow, local Whisper and OpenAI results is pending. The runtime still uses browser speech and the typed path.

## Next priorities

1. Verify the dashboard deadline, team standing, common problem fit, required artifacts, judging and any Wispr Flow evidence. Public deadline variants conflict. See the [submission brief](HACKATHON_SUBMISSION.md).
2. Rehearse the [demo](DEMO_SCRIPT.md) on a real Android phone in Hindi. Capture evidence using fictional data and record voice failures honestly.
3. Obtain authorization and a host only if a publishable HTTPS demo is needed. Keep the pilot, backup, identity and LokOS interoperability work behind validation of the original workflow.

The [known limitations](KNOWN_LIMITATIONS.md) and [decisions](DECISIONS.md) document the scope for the next iteration.
