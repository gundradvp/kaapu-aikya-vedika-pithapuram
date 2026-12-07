// Transliterate Telugu script to normalized phonetic Latin for English-to-Telugu search
const INDEPENDENT_VOWELS: Record<string, string> = {
  అ: 'a', ఆ: 'aa', ఇ: 'i', ఈ: 'ee', ఉ: 'u', ఊ: 'oo', ఋ: 'ru', ఎ: 'e', ఏ: 'e', ఐ: 'ai', ఒ: 'o', ఓ: 'o', ఔ: 'au',
};

const CONSONANTS: Record<string, string> = {
  క: 'k', ఖ: 'kh', గ: 'g', ఘ: 'gh', ఙ: 'ng',
  చ: 'ch', ఛ: 'ch', జ: 'j', ఝ: 'jh', ఞ: 'ny',
  ట: 't', ఠ: 'th', డ: 'd', ఢ: 'dh', ణ: 'n',
  త: 't', థ: 'th', ద: 'd', ధ: 'dh', న: 'n',
  ప: 'p', ఫ: 'ph', బ: 'b', భ: 'bh', మ: 'm',
  య: 'y', ర: 'r', ఱ: 'r', ల: 'l', ళ: 'l', వ: 'v',
  శ: 'sh', ష: 'sh', స: 's', హ: 'h',
};

const MATRAS: Record<string, string> = {
  'ా': 'aa', 'ి': 'i', 'ీ': 'ee', 'ు': 'u', 'ూ': 'oo',
  'ృ': 'ru', 'ె': 'e', 'ే': 'e', 'ై': 'ai', 'ొ': 'o', 'ో': 'o', 'ౌ': 'au',
};

const VIRAMA = '్';
const ANUSVARA = 'ం';
const VISARGA = 'ః';

export function teluguToLatin(input: string): string {
  const chars = Array.from(input);
  let out = '';
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (INDEPENDENT_VOWELS[ch]) {
      out += INDEPENDENT_VOWELS[ch];
    } else if (CONSONANTS[ch]) {
      const next = chars[i + 1];
      out += CONSONANTS[ch];
      if (next === VIRAMA) {
        i++; // skip virama, no inherent 'a'
      } else if (next && MATRAS[next]) {
        out += MATRAS[next];
        i++;
      } else {
        out += 'a';
      }
    } else if (ch === ANUSVARA) {
      out += 'm';
    } else if (ch === VISARGA) {
      out += 'h';
    } else if (MATRAS[ch]) {
      out += MATRAS[ch];
    } else {
      out += ch;
    }
  }
  return out;
}

function normalizePhonetic(str: string): string {
  return str
    .toLowerCase()
    .replace(/['’.,()\-/&]/g, ' ')
    .replace(/ph/g, 'f')
    .replace(/sh/g, 's')
    .replace(/ch/g, 'c')
    .replace(/th/g, 't')
    .replace(/dh/g, 'd')
    .replace(/bh/g, 'b')
    .replace(/kh/g, 'k')
    .replace(/gh/g, 'g')
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/aa/g, 'a')
    .replace(/w/g, 'v')
    .replace(/z/g, 'j')
    .replace(/m([tdkgjcs])/g, 'n$1')
    .replace(/n([pb])/g, 'm$1')
    .replace(/([a-z])\1+/g, '$1') // collapse double letters (rr->r, tt->t, ll->l)
    .replace(/\s+/g, ' ')
    .trim();
}

export function matchesBilingualQuery(text: string, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  if (text.toLowerCase().includes(q)) return true;

  const latinText = teluguToLatin(text);
  if (latinText.toLowerCase().includes(q)) return true;

  const normText = normalizePhonetic(latinText);
  const normQuery = normalizePhonetic(teluguToLatin(q));
  if (!normQuery) return false;

  const tokens = normQuery.split(' ').filter(Boolean);
  return tokens.every((tok) => normText.includes(tok));
}
