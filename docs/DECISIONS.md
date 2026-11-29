# Engineering decisions

- **Integer rupees.** A valid entry contains only known financial fields and positive whole rupees up to ₹99,99,999 per component. A zero cash count is permitted. Speech supplies candidate fields only.
- **Extra repayments.** A repayment beyond outstanding debt requires an extra “पक्का” and normal confirmation. Debt is floored at zero and the excess is tracked separately. The full received amount counts toward deposits. Excess never silently pays a future loan.
- **Repeat handling.** Identical active amounts for the same member and meeting require “दोबारा” followed by a fresh confirmation. This catches exact financial repeats. A legitimately separate repeat remains possible and a reversed entry can be correctly re-entered.
- **Group loan policy.** The room agrees and the facilitator supplies “मंज़ूर.” This is a process cue. The phone does not verify speakers, votes, eligibility, funds or quorum.
- **Cash.** Compare savings and repayments with cash collected during this meeting. Keep opening cash and loan payouts physically separate from that count. The app shows the amount issued separately. A mismatch may be saved explicitly and cannot be silently recorded as matched.
- **Audit and concurrency.** Keep original entries and linked reversals. Web Locks and a storage snapshot comparison guard same-origin concurrent tabs of this app. Browser storage can still be changed or cleared by someone with device access. It is not an immutable audit archive.
- **Privacy.** Home hides the shared ledger and asks the person to move somewhere private or connect earphones. No transcript, voice audio or identity evidence is persisted by Bol Bahi. Browser speech behavior is separate. Use only fictional data in any publicly hosted build.
- **Hosting.** No framework or paid speech API. Build plain static files. Publish or submit only with explicit authorization and verified event requirements.
