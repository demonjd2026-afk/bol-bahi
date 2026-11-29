# Audit and execution roadmap

Baseline reviewed 30 November 2026. The initial build was a dependency-free mobile web app with Home and Meeting, five fictional members, a Hindi Web Speech API adapter, a deterministic state machine, local storage, a keyboard demo and six ledger tests. Preserve this structure.

| Priority | Baseline finding | Acceptance |
| --- | --- | --- |
| P0 | Undo deletes evidence. Repeat proposals are indistinguishable from accidental repeats. Tab writes can race. | Append linked reversals. Require explicit repeat intent. Serialize storage mutations across tabs and reject stale writes. |
| P0 | Meeting closes on a deposits readout without a counted amount or discrepancy state. | Capture and confirm cash independently, surface the variance, allow a recount, and persist matched, discrepant or unverified closure. Track payouts separately. |
| P0 | Recognition can stall without an end event. Playback failure can leave an unseen spoken-only confirmation active. | Bound recognition start/stop and prompt waits, reject late callbacks, pause on unplayed prompts, clear pending money operations on interruption. |
| P1 | On Home the shared table exposes balances. Loan responses lack an explicit meeting policy. | Hide the table on Home, obtain a private-listening acknowledgment, document shared-device trust and verbal approval. |
| P1 | Hindi and mixed terminology work for core examples. Additional forms, silence, corrections and ambiguous names need tests. | Targeted prompts and conservative parsing with mixed and adversarial fixtures. |
| P1 | Keyboard demo had been tested once. Browser API failures, mobile accessibility, build output and deployment instructions lacked reproducible checks. | Test ledger, persistence and simulated browser speech. Verify static build and responsive browser flow. Record device acceptance separately. |
| P1 | Public dates conflict and round-specific details are unavailable without participant access. | Record public evidence and verify actual prompt, requirements, deadline and eligibility in the participant account. |
| P2 | The product story stopped at voice entry. | Demonstrate member verification, a detected mismatch, a linked reversal and a confirmed count. |
| P3 | Fixed group, local storage, no backup, access control or reporting integration. | Validate the workflow with SHGs before designing real-data authorization, backup, multi-device operation and LokOS interoperability. |

A phone-on-speaker rehearsal with real Hindi speech and overlapping voices is a release gate for a voice-first competition demo. See [test report](TEST_REPORT.md) and [status](PROJECT_STATUS.md) for evidence and remaining work.
