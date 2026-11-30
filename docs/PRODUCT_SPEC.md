# Product specification

**Apna paisa. Apna hisaab. Apni awaaz.**

Bol Bahi serves women's rural self-help groups that already run their meetings aloud, including members who cannot independently read the register. Target accents include Bhojpuri, Maithili and Bundeli in Hindi speech. The prototype uses five fictional names and browser speech recognition in Hindi, Bengali, Telugu, Tamil, Kannada, Malayalam and Odia, with no claim of dialect accuracy. Keep the two screens and one shared phone.

| Moment | Required experience |
| --- | --- |
| Home | Start or resume from one microphone tap and a voice command. Ask for a named balance, then acknowledge private listening before hearing savings, debt and the next installment. |
| Roll call | Speak each name. Accept “haazir.” Record absence after five seconds of waiting. Persist progress. |
| Deposits | Accept a named savings and/or repayment amount with mixed terms. Speak the amount and resulting balances. Save only after “haan.” |
| Loans | Speak a proposed loan. The leader asks the room and says “manzoor” after agreement. Preserve the verbal approval type. |
| Exceptions | Ask for the uncertain name or amount. Escalate unusually large savings, excess repayments and probable repeats. After two failed reply attempts, discard the pending proposal and move on. |
| Correction | Reverse the most recent active entry in the open meeting and speak what changed. Preserve its record and linked reversal. |
| Closing | Read expected deposits. Ask for an independently counted amount, read it back, and show any discrepancy. Save a match, an acknowledged difference or an explicit unverified closure. |
| Demo | Show mic state, transcript, proposed readback, confirmed rows and cash result. Typed inputs use the same workflow. |

V1 deliberately uses fixed sample members and one browser. It handles accounting records without moving funds or integrating a bank. Technology, privacy and cash policies are described in [decisions](DECISIONS.md).
