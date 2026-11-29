# Test report

30 November 2026 IST. All records used were fictional.

| Verification | Result | Evidence |
| --- | --- | --- |
| `npm test` | 22 tests passed | 13 ledger and parsing tests, 4 storage tests and 5 simulated browser speech tests. |
| `npm run eval:voice` | 9 synthetic reference cases passed | Checks exact transaction fields and when to ask for clarification in Hindi and Bengali. No recorded audio or provider accuracy was tested. |
| `npm run build` | Passed | Seven dependency-free files totaling about 70 KB uncompressed. |
| Built app, loopback browser, 375 × 812 viewport | Passed for the typed demo | Roll call advanced, the Sunita payment updated only after approval, a repeat was challenged, a loan reversal was shown, a ₹50 mismatch was detected, and a matched ₹250 receipt survived reload. The page and ledger fit the observed 375 px viewport without horizontal overflow. |
| Home lookup in browser | Passed for the typed demo | Shared ledger hidden. Privacy prompt displayed before the balance and installment. |
| Speech recognizer lifecycle | Simulated only | Fake Web Speech events cover permission denial, missing end event, stale and duplicate finals, playback failure and automatic rearming. |
| Bengali built app | Passed with typed input | Localized meeting, pending readback, ₹50 shortfall, ₹250 matched recount, return to Home and language persistence after reload. |
| Real Hindi and Bengali speech and speaker playback | Pending | Android Chrome, actual microphone and both system voices required. Test multiple speakers, background noise and strong speaker echo. |
| Accessibility | Partial | Responsive browser observation, accessible control names, live state, keyboard targets and focus styles. Screen-reader and low-literacy user tests pending. |
| Hosting | Local build served and loaded | External HTTPS hosting and mobile-device checks pending authorization and access. |

## Phone acceptance test

Use an Android phone on speaker, the selected Hindi or Bengali system voice, and a fresh fictional session. Run the whole demo once on a quiet connection and once with more than one person nearby. Verify the mic stops during each prompt, the app's “मंज़ूर” cannot save its own loan proposal, denied mic access falls back to typed mode, no-speech resumes within the browser's capabilities, the five-second attendance timer starts after the prompt, and reloading clears a pending confirmation while retaining committed records. Record the browser version and what worked or failed.
