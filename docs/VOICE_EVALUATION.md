# Voice evaluation and integration plan

Bol Bahi’s differentiator is that members can hear and dispute their own entries and reconcile the cash together. A speech upgrade should improve that verification loop. Measure exact financial meaning, clarification behavior and response time before choosing a provider.

## Compare transcripts with the existing ledger

1. Open [the fictional cases in seven languages](../eval/voice-cases.json). Record the reference utterances on a phone at meeting distance. Capture separate sets for quiet and background chatter. Leave the silence case as a short clip with no command.
2. Run the same clips through each candidate where possible. Save final transcript strings as a JSON object keyed by case ID. Use a separate file per provider and take. Store scratch clips and transcripts outside the repository. An empty string means the provider returned no speech. Omit a case entirely when it has not been run.

   ```json
   {
     "mixed-savings-repayment": "सुनीता पचास रुपये saving दो सौ installment",
     "silence": ""
   }
   ```

3. Score each file with the production parser and conversation rules. A mismatch returns a nonzero exit code. Partial files report coverage.

   ```sh
   npm run eval:voice
   npm run eval:voice -- /path/to/provider-transcripts.json
   ```

## What the evaluator reports

- **Exact match.** The share of utterances where the whole result is right: the next step, the member and every amount. This is the strict joint measure used for spoken language understanding. [SLU survey](https://arxiv.org/abs/2103.03095) · [SLURP](https://arxiv.org/abs/2011.13205)
- **Intent accuracy and slot F1.** Whether the app chose the right next step, and precision and recall over the member and amount fields.
- **Wrong proposals.** A readback that names the wrong member or amount, or an unexpected command. This is the safety number and the target is zero on clean text.
- **Word and character error rate.** Printed when you supply transcripts, comparing each transcript with the reference text. Published Indian-language benchmarks such as [Vistaar](https://github.com/AI4Bharat/vistaar) report word error rates that differ widely by language, domain and engine, so measure the engine you plan to use on meeting speech before quoting any accuracy.

## Simulated recognition errors

```sh
npm run eval:noise
```

This injects one error into each reference utterance (a dropped, repeated, swapped or joined word, or a dropped or swapped character) with a fixed seed, and reports how often the result is unchanged, becomes a question or retry, or becomes a wrong proposal. On 30 November 2026 it ran 6,379 utterances: 31.9% unchanged, 65.7% asked again, 2.4% wrong proposal. Dropping a word, usually a number word such as "two" in "two hundred", caused most wrong proposals. The readback and spoken confirmation exist to catch exactly these. This run is text only. It is not a measure of real recognition accuracy.

## Sources checked for the vocabulary

Number words were compared with published tables: [Odia numerals](https://en.wikipedia.org/wiki/Odia_numerals) on Wikipedia for 0 to 99, and Omniglot's number pages for [Tamil](https://www.omniglot.com/language/numbers/tamil.htm), [Kannada](https://www.omniglot.com/language/numbers/kannada.htm) and [Malayalam](https://omniglot.com/language/numbers/malayalam.htm). Telugu forms were compared with [Preply's Telugu number guide](https://preply.com/en/blog/numbers-in-telugu). Spelling variants those pages list were added. Chrome's recognizer follows [Google's speech-to-text language list](https://docs.cloud.google.com/speech-to-text/docs/v1/speech-to-text-supported-languages), which has no Odia entry.

The built-in run uses reference text. The evaluator checks the proposed member, payment type, integer rupees and the required approval or clarification step. It flags wrong proposals or unexpected state changes separately. It works in memory and never sends audio or changes browser records. Record latency, network conditions and actual microphone behavior separately. For browsers or dictation apps that only accept live speech, record those results as separate live-rehearsal evidence.

## Candidate experiments

| Option | What to try | Evidence to collect |
| --- | --- | --- |
| Wispr Flow | On desktop or phone with Flow installed, focus **Type a demo command**, dictate a fictional entry, then press **Send**. For the build story, use Flow to dictate a development prompt and retain evidence of actual use if the round requests it. | Note the input path, what the transcript preserved, and where corrections were needed. |
| Local Whisper | Follow upstream `whisper.cpp` build/model instructions. Use a multilingual model. Transcribe a short Hindi WAV with `whisper-cli -m models/ggml-base.bin -l hi -f clip.wav -otxt` from that checkout, adjusting the CLI and model paths as needed. | Compare exact fields, response latency and model resource use. Local inference on a laptop does not establish offline mobile support. |
| OpenAI transcription | With approved API access and fictional clips, compare `gpt-transcribe` on bounded recordings first. Test `gpt-live-transcribe` separately if live latency warrants it. | Compare exact fields, false proposals, turnaround time, and behavior under connection failure. Hosted `whisper-1` is deprecated. |
| OpenAI LLM | Try schema-constrained extraction only on transcripts the rules cannot resolve. Build the schema around an intent, literal evidence, potential member and amount fields, and an explicit clarification outcome. | Reject unsupported names or amounts, require exact evidence for proposed values and measure whether it resolves more cases without adding wrong proposals. |

Sources for setup and model availability. [Wispr Flow for developers](https://wisprflow.ai/developers) · [whisper.cpp](https://github.com/ggml-org/whisper.cpp) · [OpenAI transcription](https://developers.openai.com/api/docs/guides/transcription) · [OpenAI Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs?api-mode=responses)

## How a winning candidate would fit

Keep the current mic and typed path available. Add the chosen transcription source before the parser. For a hosted provider, keep credentials on a server and make cloud use explicit. A transcript can propose fields, but an external model never receives a ledger-write tool or confirms approval, reversal or closure. The app reads back exact amounts, checks the live pending state and requires a fresh human reply. Use fictional clips for hackathon evaluation.

The comparator is implemented. Provider integration and actual comparison runs are pending. The public hackathon brief describes building with Wispr Flow. Check the participant rules for required Flow evidence, runtime integrations and allowed tools before final submission.
