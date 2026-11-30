import { bengaliAliases, bengaliHundreds, bengaliNumbers } from './bengali.mjs';
import { packs } from './locales/index.mjs';

// Speech engines sometimes insert zero-width joiners inside Indic words. Compare without them.
// Older Malayalam text writes chillu letters as consonant + virama + joiner. Use the single letter.
const chillu = { 'ണ': 'ൺ', 'ന': 'ൻ', 'ര': 'ർ', 'ല': 'ൽ', 'ള': 'ൾ' };
export const plain = word => word.normalize('NFC')
  .replace(/([ണനരലള])\u0d4d\u200d/g, (_, letter) => chillu[letter])
  .replace(/[\u200c\u200d]/g, '').toLowerCase();

const hindiNumbers = `शून्य एक दो तीन चार पाँच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस चालीस इकतालीस बयालीस तैंतालीस चवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास पचास इक्यावन बावन तिरपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ साठ इकसठ बासठ तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उन्नासी अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी नब्बे इक्यानवे बानवे तिरानवे चौरानवे पचानवे छियानवे सत्तानवे अट्ठानवे निन्यानवे`.split(' ');
const romanNumbers = `zero ek do teen chaar paanch chhe saat aath nau das gyarah barah terah chaudah pandrah solah satrah atharah unnees bees ikkees baees teis chaubees pachchees chhabbees sattais atthais untees tees iktees battees taintees chauntees paintees chhattees saintees adtees untalees chalees iktalees bayalees taintalees chavalees paintalees chhiyalees saintalees adtalees unchaas pachaas ikyavan bavan tirpan chauvan pachpan chhappan sattavan atthavan unsath saath iksath baasath tirsath chaunsath painsath chhiyasath sadsath adsath unhattar sattar ikhattar bahattar tihattar chauhattar pachhattar chhihattar satahattar athahattar unasi assi ikyasi bayasi tirasi chaurasi pachasi chhiyasi sattasi atthasi navasi nabbe ikyanve baanve tiranve chauranve pachanve chhiyanve sattanve atthanve ninyanve`.split(' ');
const numbers = new Map(hindiNumbers.map((word, value) => [word, value]));
romanNumbers.forEach((word, value) => numbers.set(word, value));
for (const [value, aliases] of [
  [3, 'tin'], [4, 'char'], [5, 'पांच panch'], [6, 'छह छः छे che chhah'],
  [15, 'पन्द्रह'], [20, 'bis'], [25, 'pachis pachchis'], [40, 'chalis chaalis'],
  [50, 'pachas pachass'], [60, 'sath'], [75, 'pachattar'],
]) {
  for (const word of aliases.split(' ')) numbers.set(word, value);
}

for (const [word, value] of bengaliNumbers) numbers.set(word.normalize('NFC'), value);

// Words that expand to several tokens: fused hundreds and thousands, or one-word commands.
const compounds = new Map([...bengaliHundreds].map(([word, digit]) => [word, [digit, 'hundred']]));
// Tens that some languages follow with a separate unit word, as in Telugu "ఇరవై ఐదు" for 25.
const additiveTens = new Set();
const packAliases = {};
for (const { lexicon } of packs) {
  for (const [word, value] of lexicon.numbers) numbers.set(plain(word), value);
  for (const word of lexicon.additiveTens ?? []) additiveTens.add(plain(word));
  for (const [word, parts] of Object.entries(lexicon.compounds ?? {})) compounds.set(plain(word), parts);
  for (const [key, words] of Object.entries(lexicon.aliases)) {
    packAliases[key] = `${packAliases[key] ?? ''} ${words}`.trim();
  }
}

const aliases = {
  saving: 'saving savings bachat बचत जमा jama jamaa',
  repayment: 'repayment kist kisht installment instalment wapas वापिस वापस किस्त किश्त',
  loan: 'loan karz karja karj कर्ज़ कर्ज कर्ज़ करजा ऋण',
  meeting: 'meeting मीटिंग मिटिंग बैठक baithak',
  start: 'start shuru shuroo शुरू चालू',
  end: 'end khatam khatm खत्म ख़त्म समाप्त बंद',
  account: 'hisaab hisab हिसाब खाता account',
  tell: 'batao bataye बताओ बताइए बताएं',
  my: 'mera meri मेरा मेरी',
  present: 'haazir hazir hajir हाज़िर हाजिर हाज़िर उपस्थित present',
  yes: 'haan han हाँ हां हा yes',
  no: 'nahi nahin नहीं नही ना no',
  wrong: 'galat गलत ग़लत wrong',
  approve: 'manzoor manjur manzur मंज़ूर मंजूर मंज़ूर approved',
  sure: 'pakka पक्का',
  last: 'pichla pichhla पिछला पिछली last',
  repeat: 'dobara दुबारा दोबारा repeat',
  private: 'akele akeli अकेले अकेली niji निजी',
  count: 'gina गिना गिने gine गिनी counted',
  difference: 'farak fark फ़र्क फर्क अंतर difference',
  note: 'darj दर्ज note',
  without: 'bina बिना without',
  hundred: 'sau so सौ hundred',
  thousand: 'hazaar hajar hazar हजार हज़ार हज़ार thousand',
  lakh: 'lakh lac लाख',
  half: 'aadha adha आधा',
  onehalf: 'dedh डेढ़ डेढ',
  twohalf: 'dhai ढाई',
  and: 'aur और and',
  home: 'ghar घर home',
  go: 'chalo चलो चलिए go',
  microphone: 'mic mike माइक microphone',
  off: 'off',
  help: 'madad मदद help',
  filler: 'rs rupee rupees rupaya rupaye rupaiye rupay रुपया रुपये रुपए रूपए रूपये ko को ki की ka का ke के didi दीदी hai है hain हैं ji जी hoon हूँ हूं main मैं karo करो',
};
const canonical = new Map(Object.entries(aliases).flatMap(([key, words]) =>
  `${words} ${bengaliAliases[key] ?? ''} ${packAliases[key] ?? ''}`.trim().split(/\s+/).map(word => [plain(word), key])
));

// Exposed so tests can prove that no word carries two meanings across languages.
export const lexicon = { numbers, canonical, compounds, additiveTens };

export function tokens(text) {
  const normalized = plain(text)
    // Devanagari, Bengali, Odia, Tamil, Telugu, Kannada and Malayalam digits share one block layout.
    .replace(/[०-९০-৯୦-୯௦-௯౦-౯೦-೯൦-൯]/g, digit => String((digit.codePointAt(0) - 0x966) % 0x80))
    .replace(/[−–]/g, '-')
    .replace(/([+-])\s+(?=\d)/g, '$1')
    .replace(/\d+(?:,\d+)+/g, group =>
      /^(?:\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})+,\d{3})$/.test(group)
        ? group.replaceAll(',', '') : group);
  return (normalized.match(/[+-]?\d+(?:\.\d+)?|[\p{L}\p{M}]+/gu) ?? [])
    .flatMap(word => compounds.get(word) ?? [canonical.get(word) ?? word]);
}

export function amount(words, { allowZero = false } = {}) {
  const parts = words.filter(word => word !== 'filler');
  if (!parts.length) return null;
  if (allowZero && parts.length === 1 && (numbers.get(parts[0]) === 0 || /^0+$/.test(parts[0]))) return 0;
  const scales = { hundred: 100, thousand: 1000, lakh: 100000 };
  const fractions = { half: 0.5, onehalf: 1.5, twohalf: 2.5 };
  let total = 0;
  let group = 0;
  let current = null;
  let limit = Infinity;
  let hundreds = false;
  let tens = false;
  for (const word of parts) {
    const value = numbers.get(word) ?? (Object.hasOwn(fractions, word) ? fractions[word] : null) ??
      (/^[+-]?\d+(?:\.\d+)?$/.test(word) ? Number(word) : null);
    if (value !== null) {
      if (tens && numbers.has(word) && value >= 1 && value <= 9) {
        current += value;
        tens = false;
        continue;
      }
      if (current !== null || value <= 0 || value >= limit || (hundreds && value >= 100)) return null;
      current = value;
      tens = additiveTens.has(word);
      continue;
    }
    tens = false;
    const scale = Object.hasOwn(scales, word) ? scales[word] : null;
    if (!scale || scale >= limit || (current !== null && current >= 100)) return null;
    if (scale === 100) {
      if (hundreds) return null;
      group = (current ?? 1) * scale;
      hundreds = true;
    } else {
      total += (group + (current ?? (group ? 0 : 1))) * scale;
      limit = scale;
      group = 0;
      hundreds = false;
    }
    current = null;
  }
  const result = total + group + (current ?? 0);
  return Number.isSafeInteger(result) && result > 0 && result <= 9999999 ? result : null;
}

export const kinds = ['saving', 'repayment', 'loan'];
export const clean = words => words.filter(word => word !== 'filler');
const trimJoin = words => words.filter((word, index) =>
  word !== 'and' || (index > 0 && index < words.length - 1));

export function paymentParts(words) {
  const input = clean(words);
  const markers = input.flatMap((word, index) => kinds.includes(word) ? [index] : []);
  if (!markers.length || new Set(markers.map(index => input[index])).size !== markers.length) return null;
  if (markers.length > 1 && markers.some(index => input[index] === 'loan')) return null;

  function parse(prefix) {
    const values = {};
    for (let item = 0; item < markers.length; item++) {
      const marker = markers[item];
      const chunk = prefix
        ? input.slice(marker + 1, markers[item + 1] ?? input.length)
        : input.slice((markers[item - 1] ?? -1) + 1, marker);
      const parsed = amount(trimJoin(chunk));
      values[input[marker]] = parsed;
    }
    return values;
  }
  const before = trimJoin(input.slice(0, markers[0]));
  const after = trimJoin(input.slice(markers.at(-1) + 1));
  if (before.length && after.length) return null;
  if (markers.length > 1 && !before.length && !after.length) return null;
  if (!before.length && after.length) return parse(true);
  return parse(false);
}

export function distance(left, right) {
  const a = [...left];
  const b = [...right];
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (const [index, letter] of a.entries()) {
    const row = [index + 1];
    for (const [column, other] of b.entries()) {
      row.push(Math.min(row[column] + 1, previous[column + 1] + 1,
        previous[column] + (letter === other ? 0 : 1)));
    }
    previous = row;
  }
  return previous[b.length];
}
