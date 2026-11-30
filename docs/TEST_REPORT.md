# Test report

30 November 2026 IST. All records used were fictional.

| Verification | Result | Evidence |
| --- | --- | --- |
| `npm test` | 48 tests passed | Ledger and parsing, storage, simulated browser speech, the static server, and the seven languages. |
| Whole meeting per language | Passed for all seven | Each language runs roll call, deposit, readback, repeat challenge, loan approval, reversal, large-amount check, missing amount, shortfall, recount, receipt and private balance, using the phrases shown on screen. |
| Vocabulary integrity | Passed | No word is both a number and a command, no alias maps to two meanings across languages, and no member name clashes with a command or another member. |
| Number words | Passed | 45 spoken amounts across the five new languages, including joined forms and native digits, plus 11 conflicting inputs that must be refused. |
| Refusals | Passed | Two amounts, no name, two members, no payment type, unknown number words, a loan mixed with a deposit, negative amounts, over-long input and low recognition confidence never produce a saved entry. |
| `npm run eval:voice` | 52 reference utterances passed, 0 wrong proposals | Hindi 10, Bengali 3, Telugu 8, Tamil 8, Kannada 8, Malayalam 8, Odia 7. Checks exact member, rupees and next step. Reference text only. No recorded audio or speech provider was tested. |
| `npm run build` | Passed | Static files in `dist/`, no dependencies. |
| `docker compose up` | Passed | Image built from `node:22-alpine`, container reported healthy, main screen and modules served on port 8080. |
| Built app in headless Chrome, 375 × 812 | Passed for the typed path in all seven languages | Roll call, a confirmed deposit, the ₹50 shortfall and the matched ₹250 recount, with no console errors and no horizontal overflow. Run against `localhost`, the Docker container and a plain HTTP address. |
| Speech recognizer lifecycle | Simulated only | Fake Web Speech events cover permission denial, missing end event, stale and duplicate finals, playback failure and automatic rearming. |
| Real speech and speaker playback | Pending | Needs Android Chrome, a real microphone and an installed voice per language. Test several speakers, background noise and speaker echo. |
| Native-speaker review of new languages | Pending | Telugu, Tamil, Kannada, Malayalam and Odia text has not been reviewed by native speakers. |
| Accessibility | Partial | Accessible control names, live state, keyboard targets and focus styles. Screen-reader and low-literacy user tests pending. |
| Hosting | Local and container only | A public HTTPS link is optional and has not been published. |

## Phone acceptance test

Use an Android phone on speaker, the system voice for the chosen language, and a fresh fictional session. Run the whole demo once in a quiet room and once with more than one person nearby. Verify the mic stops during each prompt, the app's own approval word cannot save its own loan proposal, denied mic access falls back to typed mode, the five-second attendance timer starts after the prompt, and reloading clears a pending confirmation while keeping saved records. Repeat in each language you plan to show. Record the browser version and what worked or failed.
