export const MAX_CHARS = 180;
export const MAX_WORDS = 25;

export function countWords(text: string): number {
  const words = text.trim().split(/\s+/).filter((word) => /[A-Za-z0-9]/.test(word));
  return words.length;
}

export function validateEntry(text: unknown): string {
  if (typeof text !== 'string') throw new Error('Entry must be a string.');
  if (text.trim().length === 0) throw new Error('Entry must not be empty or whitespace.');
  if (text !== text.trim()) throw new Error('Entry must not have leading or trailing whitespace.');
  if (/[\r\n\u2028\u2029]/.test(text)) throw new Error('Entry must be a single line.');
  if (text.includes('\uFFFD') || !text.isWellFormed()) throw new Error('Entry must be valid UTF-8.');
  if (Buffer.from(text, 'utf8').toString('utf8') !== text) throw new Error('Entry must round-trip as UTF-8.');
  const chars = [...text].length;
  if (chars < 1 || chars > MAX_CHARS) throw new Error(`Entry must be 1..${MAX_CHARS} characters, got ${chars}.`);
  const words = countWords(text);
  if (words < 1 || words > MAX_WORDS) throw new Error(`Entry must be 1..${MAX_WORDS} words, got ${words}.`);
  if (/^["'`\u201C\u201D\u2018\u2019]|["'`\u201C\u201D\u2018\u2019]$/.test(text)) {
    throw new Error('Entry must not be wrapped in quotation marks.');
  }
  if (/[.!?]+["')\]]*\s+\S/.test(text)) throw new Error('Entry must be a single sentence.');
  if (!/[.!?]$/.test(text)) throw new Error('Entry must end with sentence punctuation.');
  return text;
}

export function measureEntry(text: string): { chars: number; bytes: number; words: number } {
  const entry = validateEntry(text);
  return {
    chars: [...entry].length,
    bytes: Buffer.byteLength(entry, 'utf8'),
    words: countWords(entry),
  };
}
