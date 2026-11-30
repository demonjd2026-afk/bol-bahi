# Test report

30 November 2026 IST. All records used were fictional.

| Verification | Result | Evidence |
| --- | --- | --- |
| `npm test` | 58 tests passed | Ledger and parsing, storage, simulated browser speech, the static server, the AI assist and the six languages. |
| AI assist | Passed against simulated provider replies | No key, provider detection, OpenAI-style and Anthropic-style calls, invented or malformed replies refused, other-site and oversized requests refused, provider failures hidden, per-caller and daily limits, and an assisted sentence still needing readback and confirmation. Checked by hand on the deployed app with Anthropic Claude on 30 November 2026; accuracy not measured. |
| Whole meeting per language | Passed for all six | Each language runs roll call, deposit, readback, repeat challenge, loan approval, reversal, large-amount check, missing amount, shortfall, recount, receipt and private balance, using the phrases shown on screen. |
| Vocabulary integrity | Passed | No word is both a number and a command, no alias maps to two meanings across languages, and no member name clashes with a command or another member. |
| Number words | Passed | 57 spoken amounts, including joined forms, native digits and spellings checked against published number tables, plus 9 conflicting inputs that must be refused. |
| Refusals | Passed | Two amounts, no name, two members, no payment type, unknown number words, a loan mixed with a deposit, negative amounts, over-long input and low recognition confidence never produce a saved entry. |
| `npm run eval:voice` | 49 of 49 reference utterances, 0 wrong proposals | Hindi 10, Bengali 3, Telugu 9, Tamil 9, Kannada 9, Malayalam 9. Exact match 100%, intent accuracy 100%, slot F1 100%. Reference text only. No recorded audio or speech provider was tested. |
| `npm run eval:noise` | 5,355 utterances with one injected error each | 32.2% gave the same result, 65.6% led to a question or retry, 2.2% produced a readback with a wrong member or amount. Dropping a word caused most of those (9.3% of that error type). Every one of them still needs the member's spoken confirmation before it is saved. See the [voice evaluation guide](VOICE_EVALUATION.md). |
| `npm run build` | Passed | Static files in `dist/`, no dependencies. |
| `docker compose up` | Passed | Image built from `node:22-alpine`, container reported healthy, main screen and modules served on port 8080. |
| Built app in headless Chrome, 375 × 812 | Passed for the typed path in all six languages | Roll call, a confirmed deposit, the ₹50 shortfall and the matched ₹250 recount, with no console errors and no horizontal overflow. Run against `localhost`, the Docker container and a plain HTTP address. |
| Speech recognizer lifecycle | Simulated only | Fake Web Speech events cover permission denial, missing end event, stale and duplicate finals, playback failure, a language with no installed voice and automatic rearming. |
| Language buttons and confirmation card | Passed in headless Chrome at 390 px | Checked in Hindi, Tamil and Malayalam: buttons switch language, the card shows the right member, amounts and new balances, disappears after confirmation, and nothing overflows. |
| Real speech and speaker playback | Pending | Needs Android Chrome, a real microphone and an installed voice per language. Test several speakers, background noise and speaker echo. |
| Native-speaker review of new languages | Pending | Telugu, Tamil, Kannada and Malayalam text has not been reviewed by native speakers. |
| Accessibility | Partial | Accessible control names, live state, keyboard targets and focus styles. Screen-reader and low-literacy user tests pending. |
| Hosting | Local and container only | A public HTTPS link is optional and has not been published. |

## Phone acceptance test

Use an Android phone on speaker, the system voice for the chosen language, and a fresh fictional session. Run the whole demo once in a quiet room and once with more than one person nearby. Verify the mic stops during each prompt, the app's own approval word cannot save its own loan proposal, denied mic access falls back to typed mode, the five-second attendance timer starts after the prompt, and reloading clears a pending confirmation while keeping saved records. Repeat in each language you plan to show. Record the browser version and what worked or failed.
