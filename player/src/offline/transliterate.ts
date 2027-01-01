// Lightweight offline Devanagari-to-Hinglish (Roman Hindi) transliterator.
// Preserves locked English terms, numbers, and punctuation verbatim so students
// who prefer Roman-script Hinglish can read any Hindi lesson completely offline.

const VOWELS: Record<string, string> = {
  अ: 'a',
  आ: 'aa',
  इ: 'i',
  ई: 'ee',
  उ: 'u',
  ऊ: 'oo',
  ऋ: 'ri',
  ए: 'e',
  ऐ: 'ai',
  ओ: 'o',
  औ: 'au',
  ऑ: 'o',
  ऍ: 'e',
}

const MATRAS: Record<string, string> = {
  'ा': 'aa',
  'ि': 'i',
  'ी': 'ee',
  'ु': 'u',
  'ू': 'oo',
  'ृ': 'ri',
  'े': 'e',
  'ै': 'ai',
  'ो': 'o',
  'ौ': 'au',
  'ॉ': 'o',
  'ॅ': 'e',
}

const CONSONANTS: Record<string, string> = {
  क: 'k',
  ख: 'kh',
  ग: 'g',
  घ: 'gh',
  ङ: 'n',
  च: 'ch',
  छ: 'chh',
  ज: 'j',
  झ: 'jh',
  ञ: 'n',
  ट: 't',
  ठ: 'th',
  ड: 'd',
  ढ: 'dh',
  ण: 'n',
  त: 't',
  थ: 'th',
  द: 'd',
  ध: 'dh',
  न: 'n',
  प: 'p',
  फ: 'ph',
  ब: 'b',
  भ: 'bh',
  म: 'm',
  य: 'y',
  र: 'r',
  ल: 'l',
  व: 'v',
  श: 'sh',
  ष: 'sh',
  स: 's',
  ह: 'h',
  ळ: 'l',
}

const NUKTA_MAP: Record<string, string> = {
  क: 'q',
  ख: 'kh',
  ग: 'gh',
  ज: 'z',
  ड: 'r',
  ढ: 'rh',
  फ: 'f',
}

const COMMON_WORDS: Record<string, string> = {
  'है': 'hai',
  'हैं': 'hain',
  'था': 'tha',
  'थी': 'thi',
  'थे': 'the',
  'और': 'aur',
  'या': 'ya',
  'में': 'mein',
  'से': 'se',
  'को': 'ko',
  'का': 'ka',
  'की': 'ki',
  'के': 'ke',
  'पर': 'par',
  'ने': 'ne',
  'भी': 'bhi',
  'नहीं': 'nahi',
  'न': 'na',
  'तो': 'toh',
  'ही': 'hi',
  'यह': 'yah',
  'यही': 'yahi',
  'वह': 'wah',
  'वे': 've',
  'आप': 'aap',
  'आपका': 'aapka',
  'उसका': 'uska',
  'उसकी': 'uski',
  'उसके': 'uske',
  'इसका': 'iska',
  'इसकी': 'iski',
  'इसके': 'iske',
  'उनका': 'unka',
  'उनकी': 'unki',
  'उनके': 'unke',
  'इनका': 'inka',
  'हम': 'hum',
  'जब': 'jab',
  'तब': 'tab',
  'तक': 'tak',
  'क्या': 'kya',
  'क्यों': 'kyon',
  'क्योंकि': 'kyunki',
  'कैसे': 'kaise',
  'किसी': 'kisi',
  'अगर': 'agar',
  'यदि': 'yadi',
  'लेकिन': 'lekin',
  'इसलिए': 'isliye',
  'अपनी': 'apni',
  'अपने': 'apne',
  'बराबर': 'barabar',
  'गुना': 'guna',
  'शून्य': 'shunya',
  'कुल': 'kul',
  'एक': 'ek',
  'दो': 'do',
  'तीन': 'teen',
  'हर': 'har',
  'सब': 'sab',
  'सभी': 'sabhi',
  'होता': 'hota',
  'होती': 'hoti',
  'होते': 'hote',
  'रहा': 'raha',
  'रही': 'rahi',
  'रहे': 'rahe',
  'करता': 'karta',
  'करती': 'karti',
  'करते': 'karte',
  'जाता': 'jata',
  'जाती': 'jati',
  'वस्तु': 'vastu',
  'दिशा': 'disha',
  'बल': 'bal',
  'गति': 'gati',
  'नियम': 'niyam',
  'उदाहरण': 'udaharan',
}

function transliterateWord(word: string): string {
  if (!/[\u0900-\u097F]/.test(word)) return word
  if (COMMON_WORDS[word]) return COMMON_WORDS[word]

  let out = ''
  const chars = Array.from(word)
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i]
    const next = chars[i + 1]

    if (ch === '।') {
      out += '.'
      continue
    }
    if (ch === '्' || ch === '़') continue
    if (ch === 'ं') {
      out += next && 'पफबभम'.includes(next) ? 'm' : 'n'
      continue
    }
    if (ch === 'ँ') {
      out += 'n'
      continue
    }
    if (ch === 'ः') {
      out += 'h'
      continue
    }
    if (VOWELS[ch]) {
      out += VOWELS[ch]
      continue
    }
    if (CONSONANTS[ch]) {
      if (next === '़' && NUKTA_MAP[ch]) {
        out += NUKTA_MAP[ch]
        i += 1
        const afterNukta = chars[i + 1]
        if (afterNukta && MATRAS[afterNukta]) {
          out += MATRAS[afterNukta]
          i += 1
        } else if (afterNukta === '्') {
          i += 1
        } else if (i < chars.length - 1) {
          out += 'a'
        }
      } else {
        out += CONSONANTS[ch]
        if (next && MATRAS[next]) {
          out += MATRAS[next]
          i += 1
        } else if (next === '्') {
          i += 1
        } else if (i < chars.length - 1 && (CONSONANTS[next] || VOWELS[next])) {
          out += 'a'
        }
      }
      continue
    }
    if (MATRAS[ch]) {
      out += MATRAS[ch]
      continue
    }
    out += ch
  }
  return out
}

export function devanagariToHinglish(text: string): string {
  if (!text || !/[\u0900-\u097F]/.test(text)) return text
  return text
    .replace(/।/g, '.')
    .split(/(\s+|[.,!?;:()[\]"'—–/]+)/)
    .map((tok) => transliterateWord(tok))
    .join('')
}
