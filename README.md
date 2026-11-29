# Bol Bahi · बोल बही

A mobile web prototype for running a self-help group’s savings and loan ledger aloud in Hindi. The app has two screens, five sample members, and no backend or login.

## Run locally

From this directory, run:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [Bol Bahi on localhost](http://localhost:8000/) in Chrome. On a phone, serve the same files over HTTPS. Use a browser with speech recognition, allow the microphone when prompted, and enable a Hindi system voice for spoken readbacks. Bol Bahi requests `hi-IN` and prefers a known female Hindi voice when one is available. The browser supplies speech recognition and may use an online service.

## Demo the meeting

1. Tap the mic and say **Meeting shuru**. After each name, say **Haazir**. The app marks a member absent after five seconds of waiting for a reply.
2. Say **Sunita, pachaas rupaye bachat, do sau kist**. Sunita’s readback gives ₹9,400 in savings and ₹1,800 left on her loan. Say **Haan** to save, or **Nahi** to retry.
3. Say **Geeta ko paanch hazaar karz**, then **Manzoor** to approve. A loan issued is excluded from the deposits total.
4. Say **Pichla galat hai** to undo the latest confirmed entry in the open meeting. Say **Meeting khatam** to hear deposits to compare with the cash count.
5. From Home, say **Mera hisaab batao, Sunita** to hear her savings, outstanding loan and next instalment.

**Type a demo command** runs the same ledger flow through a text box and sample buttons. Records are stored in the same browser profile and origin. Refreshing keeps confirmed entries and roll-call progress. An entry that was awaiting confirmation must be spoken again.

The balance lookup runs from the app’s Home screen. The prototype uses preset instalment amounts capped at each member’s outstanding balance.

## Checks

```sh
node --test
```
