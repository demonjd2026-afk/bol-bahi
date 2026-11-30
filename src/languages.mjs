import { packs } from './locales/index.mjs';

const hindi = {
  tag: 'hi-IN',
  names: {},
  labels: { saving: 'बचत', repayment: 'किस्त', loan: 'कर्ज़' },
  money: amount => `${amount} रुपये`,
  welcome: 'नमस्ते। बैठक के लिए कहिए, मीटिंग शुरू। अपना हिसाब सुनने के लिए, नाम के साथ कहिए, मेरा हिसाब बताओ।',
  resume: 'बैठक चल रही है। जारी रखने के लिए कहिए, मीटिंग शुरू।',
  ready: 'अपना नाम, रकम और बचत या किस्त बोलिए।',
  noise: 'आवाज़ साफ़ नहीं आई। एक एक करके बोलिए।',
  skip: 'कोई बात नहीं, बाद में लिखेंगे।',
  retry: 'ठीक है, फिर से बोलिए।',
  needAmount: 'कितना रुपया?',
  archived: 'पिछली बैठक पूरी है। गिनती दर्ज नहीं हुई।',
  paused: 'माइक बंद है। फिर शुरू करने के लिए माइक दबाइए।',
  rollCall: name => `${name} दीदी, हाज़िर हैं? जवाब दीजिए।`,
  options: names => `${names.join(' या ')}?`,
  needName: 'नाम फिर से बोलिए।',
  needEntry: 'नाम और रकम फिर से बोलिए।',
  unclearEntry: 'रकम साफ़ नहीं आई। नाम और रकम फिर से बोलिए।',
  private: 'हिसाब निजी है। अकेले में या ईयरफ़ोन लगाकर कहिए, निजी। फिर हम आपका हिसाब सुनाएँगे।',
  balance: (name, saving, loan, next) => `${name} दीदी, कुल बचत ${saving} रुपये। कर्ज़ बाकी ${loan} रुपये। ${next ? `अगली किस्त ${next} रुपये।` : 'अगली किस्त नहीं है।'}`,
  duplicate: (name, amounts) => `${name} दीदी, ${amounts} पहले दर्ज हैं। नई रकम है तो कहिए, दोबारा। जवाब दीजिए।`,
  anomaly: (name, amounts, large, over) => [
    `${name} दीदी, ${amounts}।`,
    large ? 'बचत एक हज़ार से ज़्यादा है।' : '',
    over ? `किस्त कर्ज़ से ज़्यादा है। ${over} रुपये अलग दर्ज होंगे।` : '',
    'ठीक है तो कहिए, पक्का। जवाब दीजिए।',
  ].filter(Boolean).join(' '),
  approve: (name, loan) => `${name} दीदी को ${loan} रुपये कर्ज़। सब मंज़ूर? सहमति हो तो बैठक चलाने वाली दीदी कहें, मंज़ूर। एक ही दीदी जवाब दें।`,
  confirm: (name, amounts, saving, loan) => `${name} दीदी, ${amounts} जमा। कुल बचत ${saving} रुपये। कर्ज़ बाकी ${loan} रुपये। सही है? हाँ या नहीं कहिए।`,
  saved: name => `${name} दीदी का हिसाब लिख लिया। अगली दीदी, बोलिए।`,
  noUndo: 'इस बैठक में हटाने के लिए कोई हिसाब नहीं है।',
  undo: (name, amounts) => `${name} दीदी का पिछला हिसाब हटाया। ${amounts}।`,
  cashQuestion: (total, loans) => `आज कुल ${total} रुपये जमा हुए। ${loans ? `अलग से ${loans} रुपये कर्ज़ दिए गए। ` : ''}जमा वाला पैसा गिनिए और रकम बोलिए। अभी गिन नहीं सकते तो कहिए, बिना गिने।`,
  cashRetry: 'गिनी हुई रकम बोलिए।',
  cashConfirm: actual => `आपने ${actual} रुपये गिने। सही है? हाँ या नहीं कहिए।`,
  cashMismatch: difference => `${Math.abs(difference)} रुपये ${difference < 0 ? 'कम' : 'ज़्यादा'} हैं। फिर से गिनकर रकम बोलिए, या कहिए, फ़र्क दर्ज करो।`,
  summary: ({ expected, difference, result }) => {
    const outcome = result === 'matched' ? 'गिनती हिसाब से मिली।'
      : result === 'unverified' ? 'गिनती दर्ज नहीं हुई।'
        : `${Math.abs(difference)} रुपये ${difference < 0 ? 'कम' : 'ज़्यादा'} दर्ज किए।`;
    return `इस बैठक में कुल ${expected} रुपये जमा हुए। ${outcome} बैठक पूरी हुई। घर जाने के लिए कहिए, घर चलो।`;
  },
};

const bengali = {
  tag: 'bn-IN',
  names: { sunita: 'সুনীতা', savita: 'সবিতা', geeta: 'গীতা', rekha: 'রেখা', poonam: 'পুনম' },
  labels: { saving: 'সঞ্চয়', repayment: 'কিস্তি', loan: 'ঋণ' },
  money: amount => `${amount} টাকা`,
  welcome: 'নমস্কার। বৈঠক করতে বলুন, বৈঠক শুরু। নিজের হিসাব জানতে বলুন, আমার হিসাব বলুন, আর আপনার নাম বলুন।',
  resume: 'বৈঠক চলছে। আবার চালু করতে বলুন, বৈঠক শুরু।',
  ready: 'আপনার নাম, টাকার পরিমাণ, আর সঞ্চয় না কিস্তি, বলুন।',
  noise: 'ঠিক শুনতে পাইনি। একজন একজন করে বলুন।',
  skip: 'ঠিক আছে, পরে লিখব।',
  retry: 'ঠিক আছে, আবার বলুন।',
  needAmount: 'কত টাকা?',
  archived: 'আগের বৈঠক শেষ হয়েছে। টাকা গোনার হিসাব লেখা হয়নি।',
  paused: 'মাইক বন্ধ। আবার চালু করতে মাইকের বোতাম চাপুন।',
  rollCall: name => `${name} দিদি, উপস্থিত থাকলে বলুন, হাজির। একবার উত্তর দিন।`,
  options: names => `${names.join(' না ')}? আপনার নাম বলুন।`,
  needName: 'আপনার নাম আবার বলুন।',
  needEntry: 'নাম আর টাকার পরিমাণ আবার বলুন।',
  unclearEntry: 'টাকার পরিমাণ বুঝতে পারিনি। নাম আর টাকার পরিমাণ আবার বলুন।',
  private: 'এটা ব্যক্তিগত হিসাব। একা থাকলে বা ইয়ারফোন লাগিয়ে বলুন, ব্যক্তিগত। তারপর হিসাব শোনাব।',
  balance: (name, saving, loan, next) => `${name} দিদি, মোট সঞ্চয় ${saving} টাকা। ঋণ বাকি ${loan} টাকা। ${next ? `পরের কিস্তি ${next} টাকা।` : 'আর কিস্তি নেই।'}`,
  duplicate: (name, amounts) => `${name} দিদি, ${amounts} আগেই লেখা হয়েছে। আলাদা জমা হলে বলুন, আরেকবার। তারপর যাচাই করুন।`,
  anomaly: (name, amounts, large, over) => [
    `${name} দিদি, ${amounts}।`,
    large ? 'সঞ্চয় এক হাজারের বেশি।' : '',
    over ? `কিস্তি বাকি ঋণের চেয়ে বেশি। ${over} টাকা আলাদা করে লেখা হবে।` : '',
    'ঠিক থাকলে বলুন, নিশ্চিত। আপনার উত্তর দিন।',
  ].filter(Boolean).join(' '),
  approve: (name, loan) => `${name} দিদির জন্য ${loan} টাকা ঋণ। সবাই রাজি থাকলে যিনি বৈঠক চালাচ্ছেন তিনি বলুন, মঞ্জুর। একজনই উত্তর দিন।`,
  confirm: (name, amounts, saving, loan) => `${name} দিদি, জমা ${amounts}। মোট সঞ্চয় ${saving} টাকা। ঋণ বাকি ${loan} টাকা। ঠিক আছে? হ্যাঁ অথবা না বলুন।`,
  saved: name => `${name} দিদির হিসাব লেখা হয়েছে। এবার পরের জন বলুন।`,
  noUndo: 'এই বৈঠকে বাদ দেওয়ার মতো কোনো হিসাব নেই।',
  undo: (name, amounts) => `${name} দিদির আগের হিসাব বাদ দিলাম। ${amounts}।`,
  cashQuestion: (total, loans) => `আজ মোট ${total} টাকা জমা হয়েছে। ${loans ? `আলাদা করে ${loans} টাকা ঋণ দেওয়া হয়েছে। ` : ''}জমার টাকা গুনে পরিমাণ বলুন। গুনতে না পারলে বলুন, না গুনে।`,
  cashRetry: 'কত টাকা গুনেছেন, বলুন।',
  cashConfirm: actual => `আপনি ${actual} টাকা গুনেছেন। ঠিক আছে? হ্যাঁ অথবা না বলুন।`,
  cashMismatch: difference => `${Math.abs(difference)} টাকা ${difference < 0 ? 'কম' : 'বেশি'}। আবার গুনে পরিমাণ বলুন, অথবা বলুন, পার্থক্য লিখুন।`,
  summary: ({ expected, difference, result }) => {
    const outcome = result === 'matched' ? 'গোনা টাকা হিসাবের সঙ্গে মিলেছে।'
      : result === 'unverified' ? 'গোনা টাকার পরিমাণ লেখা হয়নি।'
        : `${Math.abs(difference)} টাকা ${difference < 0 ? 'কম' : 'বেশি'} লেখা হলো।`;
    return `এই বৈঠকে মোট ${expected} টাকা জমা হয়েছে। ${outcome} বৈঠক শেষ। বাড়ি যেতে বলুন, বাড়ি চলো।`;
  },
};

export const languages = { 'hi-IN': hindi, 'bn-IN': bengali };
for (const pack of packs) {
  languages[pack.tag] = { tag: pack.tag, names: pack.names, nameForms: pack.nameForms ?? {}, ...pack.speech };
}
export const getLanguage = locale => Object.hasOwn(languages, locale) ? languages[locale] : hindi;
