# Architecture

- `index.html` and `src/styles.css` render Home and Meeting. `src/app.mjs` binds controls, timers and views, and routes final speech and typed commands to the same state machine.
- `src/voice.mjs` owns browser speech input and playback. It ignores late events, repeated final result indexes and audio captured during a spoken prompt. It uses bounded start and stop waits and a post-playback delay.
- `src/words.mjs` canonicalizes Hindi, Roman Hindi, mixed vocabulary and amounts. `src/ledger.mjs` owns exact confirmation, clarification, calculation, reversal and reconciliation rules. No model calculates a balance.
- `src/storage.mjs` validates local data and serializes transitions with the browser's same-origin Web Locks API. With the lock held it compares the current stored JSON to the tab's snapshot before a write. A damaged snapshot or stale tab fails closed. The committed UI changes after a successful storage write.
- The same storage key retains legacy entries. New transactions have stable IDs, time and approval type. Reversals link to existing IDs. The current and previous meeting snapshots store attendance and closure metadata, with a detailed cash tally for newly reconciled sessions. Active views derive from the append history and exclude reversed payments.
- Pending replies and the last transcript are in memory. Refresh, pause and tab visibility loss clear proposals. The shared ledger is rendered on Meeting only.

Build copies the static runtime files into `dist/`. Serve over HTTPS or loopback for browser locks and microphone access. The app makes no application-backend requests. The browser can use its speech service independently. [Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API) · [Web Locks API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API)
