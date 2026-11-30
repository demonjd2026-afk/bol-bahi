# Voice flow

| State | Reply or event | Effect |
| --- | --- | --- |
| Any active step | “मदद” / “সাহায্য”, “घर चलो” / “বাড়ি চলো”, or “माइक बंद” / “মাইক বন্ধ” | Repeat the current prompt, go Home, or stop listening. Going Home or stopping clears any unconfirmed proposal. |
| Home | “मीटिंग शुरू” | Open a new meeting or resume saved attendance, entries or cash count. |
| Home | “मेरा हिसाब बताओ, सुनीता” then “निजी” | Ask for private listening before revealing a balance. |
| Home | “पिछली बैठक” | Read the last closed meeting while it remains the current stored meeting. |
| Attendance | “हाज़िर” or five seconds after ready to listen | Record presence or absence and call the next name. |
| Entry | Name + amount + savings or installment, or both | Parse deterministically, ask for a missing name or amount, then read back. |
| Unusual or repeated proposal | “पक्का” for unusual values or “दोबारा” for an independent repeated entry | Continue to the usual readback and confirmation. |
| Readback | “हाँ” for deposits, “मंज़ूर” for loan after group agreement | Commit the pending proposal. A bare confirmation without a pending proposal commits nothing. |
| Correction | “पिछला गलत है” | Append a reversal for the last active entry and return to entry collection. |
| Count | “मीटिंग ख़त्म,” counted amount, then “हाँ” | Record a match or speak the shortfall or excess. |
| Mismatch | New count or “फ़र्क दर्ज करो” | Recount and confirm or close with the recorded difference. “बिना गिने” explicitly closes without a verified count. |

Recognized numbers include `pachaas`, `do sau`, `dedh hazaar`, Devanagari digits and valid grouped digits. Example aliases include saving/bachat/jama and kist/installment/wapas. Unsupported and ambiguous phrases prompt a retry. A pending live reply gets a 14-second response window. The second failed response clears the proposal. Ordinary browser end-of-stream reconnects when supported.

Choose one of the seven languages in the header. The [language guide](LANGUAGES.md) lists every phrase in each. The first mic tap authorizes access and plays a spoken greeting before accepting commands. Changing the language stops listening and clears pending proposals. The mic pauses after 14 seconds of inactivity on the closed receipt. Playback waits for recognition to end. The app rejects stale final results, waits another 500 ms after speech, and pauses live input when it cannot establish the handoff. Recognizer events are not evidence that the acoustic environment is safe. Rehearse on a real phone before judging.
