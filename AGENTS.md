# Bol Bahi engineering guide

Bol Bahi is a voice ledger for rural women's self-help groups in six Indian languages, Hindi first. The member must be able to hear, check and correct her own record. Keep Home and Meeting as the two screens. Preserve the dependency-free static app unless a tested product need justifies a change.

- Keep browser speech I/O separate from the deterministic conversation and ledger. Route typed demo commands through the same conversation. Never treat speech recognition as identification, consent verification or an accounting engine.
- The optional AI assist may only point at words in a heard sentence. Never let a model supply a number, a name that was not heard, a confirmation or a ledger write. Keep the key on the server.
- Persist only confirmed financial operations. Use integer rupees, preserve correction history, guard against duplicate commits and keep newer data safe during reloads and concurrent use. Never resume a stale confirmation after interruption.
- Keep the public prototype fictional. Keep personal balances behind a private-listening prompt, avoid storing raw speech or transcripts, and describe the browser's potential online speech processing. A personal listening prompt is a privacy cue, not access control.
- Test changes with `node --test`, run `npm run eval:voice`, run the local demo with `npm start` or `docker compose up`, and check the static output with `npm run build`. A new language is one file in `src/locales/`. Distinguish parser tests, simulated speech events, typed browser tests and real device tests.
- Update the relevant docs and [project status](docs/PROJECT_STATUS.md). Use the [roadmap](docs/ROADMAP.md) to prioritize financial integrity, accessibility and voice reliability. Preserve user changes. Publishing, submissions, purchases and remote Git writes require explicit authorization.
