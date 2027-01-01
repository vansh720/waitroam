import type { Dictionary } from './en';

// The wording avoids verb forms that would guess whether the patient or doctor is a man or a woman.
export const hi: Dictionary = {
  otherLanguage: 'English',
  slow: 'थोड़ा समय लग रहा है। सर्वर शायद अभी शुरू हो रहा है, इसमें एक मिनट तक लग सकता है।',

  join: {
    title: ['टोकन लें।', 'जहाँ चाहें, इंतज़ार करें।'],
    chooseDoctor: 'डॉक्टर चुनें',
    waiting: (count) => (count === 0 ? 'कोई लाइन नहीं' : `${count} लाइन में`),
    wait: (minutes) => (minutes === 0 ? 'तुरंत बारी' : `लगभग ${minutes} मिनट`),
    name: 'आपका नाम',
    phone: 'मोबाइल नंबर',
    phoneNote: 'यह सिर्फ़ क्लिनिक को दिखेगा। दिन ख़त्म होने पर हटा दिया जाएगा।',
    submit: 'मेरा टोकन लें',
    submitting: 'टोकन बन रहा है',
    noDoctors: 'अभी कोई डॉक्टर मरीज़ नहीं देख रहे हैं। कृपया डेस्क पर पूछें।',
    openToken: (code) => `आपका टोकन ${code} अभी चालू है`,
    openTokenAction: 'खोलें',
  },

  token: {
    yours: 'आपका टोकन',
    live: 'लाइव',
    savedCopy: 'सेव की गई कॉपी',
    peopleAhead: (count) => (count === 1 ? 'व्यक्ति आपसे पहले' : 'लोग आपसे पहले'),
    minutes: 'मिनट बाकी',
    minutesAsOf: (time) => `मिनट, ${time} के अनुसार`,
    inside: 'अभी अंदर',
    next: 'अगला',
    you: 'आप',
    more: (count) => `${count} और`,
    onBreak: (doctor, time) => `${doctor} ${time} तक ब्रेक पर हैं।`,
    freeUntil: (time) => `लगभग ${time} तक आपके पास समय है।`,
    stayNear: 'क्लिनिक के आस-पास रहें।',
    comeBack: 'अब क्लिनिक लौट आइए।',
    youAreNext: 'अगली बारी आपकी है। कृपया क्लिनिक में रहें।',
    backBy: (time) => `इंटरनेट न हो, तब भी ${time} तक लौट आइए।`,
    directions: 'क्लिनिक का रास्ता',
    expectedAt: 'अनुमानित समय',
    cancel: 'टोकन रद्द करें',
  },

  alerts: {
    label: 'सूचनाएँ',
    off: 'समय होने पर सूचना पाएँ।',
    turnOn: 'चालू करें',
    on: 'इस फ़ोन पर सूचना आएगी।',
    failed: 'सूचनाएँ चालू नहीं हो पाईं। यह पेज खुला रखें, बारी आने पर घंटी बजेगी।',
    blocked: 'इस साइट की सूचनाएँ बंद हैं। यह पेज खुला रखें, बारी आने पर घंटी बजेगी।',
    unavailable: 'यह पेज खुला रखें। बारी आने पर घंटी बजेगी।',
    needsHomeScreen:
      'सूचना पाने के लिए Share दबाएँ, फिर "Add to Home Screen" चुनें और Waitroam वहीं से खोलें।',
    install: 'होम स्क्रीन पर जोड़ें',
    welcomeTitle: 'आप लाइन में हैं',
    welcomeText: (code) => `टोकन ${code}। बारी पास आने पर सूचना आएगी।`,
  },

  cancel: {
    title: (code) => `टोकन ${code} रद्द करें?`,
    text: 'लाइन में आपकी जगह चली जाएगी।',
    confirm: 'हाँ, रद्द करें',
    keep: 'टोकन रखें',
  },

  turn: {
    title: 'आपकी बारी है',
    text: (doctor) => `कृपया ${doctor} के पास जाइए।`,
    goTo: 'यहाँ जाइए',
    show: 'दरवाज़े पर यह दिखाएँ',
    delay: 'मुझे कुछ मिनट और चाहिए',
    delayNote: 'दो लोग तक आपसे पहले जाएँगे। ऐसा एक ही बार हो सकता है।',
  },

  missed: {
    title: 'आपकी बारी निकल गई',
    text: (code, times) => `${code} को ${Math.max(1, times)} बार बुलाया गया। आपका टोकन अब भी चलेगा।`,
    ifRejoin: 'अभी दोबारा जुड़ने पर',
    note: 'क्लिनिक पहुँचकर ही दोबारा जुड़ें।',
    rejoin: 'मैं यहाँ हूँ, दोबारा जोड़ें',
  },

  done: { title: 'आपकी विज़िट पूरी हुई', text: 'आप जल्दी स्वस्थ हों।' },
  cancelled: { title: 'आपका टोकन रद्द हो गया', text: 'नया टोकन आज कभी भी लिया जा सकता है।' },
  expired: { title: 'यह टोकन अब नहीं चलेगा', text: 'टोकन सिर्फ़ उसी दिन चलता है, जिस दिन लिया हो।' },
  newToken: 'नया टोकन लें',

  offline: {
    title: 'इंटरनेट नहीं है',
    text: (time) => `${time} तक की जानकारी है। इंटरनेट आते ही अपडेट हो जाएगी।`,
  },

  loading: 'लोड हो रहा है',
  tryAgain: 'फिर कोशिश करें',

  errors: {
    doctorId: 'डॉक्टर चुनें',
    name: 'अपना नाम लिखें',
    phone: '10 अंकों का मोबाइल नंबर लिखें',
    TOO_MANY_TOKENS: 'इस नंबर पर आज तीन टोकन हैं। कृपया डेस्क पर पूछें।',
    TOO_MANY_TRIES: 'यहाँ से बहुत सारे टोकन लिए गए हैं। कृपया डेस्क पर पूछें।',
    ALREADY_DELAYED: 'और समय एक ही बार माँगा जा सकता है।',
    QUEUE_CHANGED: 'लाइन अभी आगे बढ़ी है। कृपया अपना टोकन देखें।',
    TOKEN_EXPIRED: 'यह टोकन किसी और दिन का है।',
    network: 'क्लिनिक से संपर्क नहीं हो रहा। अपना इंटरनेट देखें।',
    other: 'कुछ गड़बड़ हुई। कृपया फिर कोशिश करें।',
    clinicTitle: 'यह क्लिनिक नहीं मिला',
    clinicText: 'कोड दोबारा स्कैन करें, या क्लिनिक के डेस्क पर पूछें।',
    tokenTitle: 'यह टोकन नहीं मिला',
    tokenText: 'लिंक देखें, या क्लिनिक के डेस्क पर पूछें।',
    loadTitle: 'पेज नहीं खुल रहा',
  },
};
