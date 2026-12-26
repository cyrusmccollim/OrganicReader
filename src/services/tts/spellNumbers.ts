import * as ar from 'n2words/ar';
import * as cs from 'n2words/cs';
import * as de from 'n2words/de';
import * as en from 'n2words/en';
import * as es from 'n2words/es';
import * as fi from 'n2words/fi';
import * as fr from 'n2words/fr';
import * as hi from 'n2words/hi';
import * as hu from 'n2words/hu';
import * as it from 'n2words/it';
import * as nl from 'n2words/nl';
import * as pl from 'n2words/pl';
import * as pt from 'n2words/pt-BR';
import * as ro from 'n2words/ro';
import * as ru from 'n2words/ru';
import * as sv from 'n2words/sv';
import * as tr from 'n2words/tr';
import * as uk from 'n2words/uk';
import * as vi from 'n2words/vi';
import { slovakCardinal } from './slovakCardinal';

interface NumberWords {
  toCardinal: (value: string) => string;
  toOrdinal?: (value: string) => string;
  toCurrency?: (value: string, options: { currency: any }) => string;
}

interface NumberStyle {
  words: NumberWords;
  /** The decimal mark; the other of "." and "," groups thousands. */
  decimal: '.' | ',';
  /** A number with a percent sign. */
  percent: (number: string) => string;
  /** What follows a number written as an ordinal, as in "21st". */
  ordinalSuffix?: string;
  /** For languages that count years in hundreds: 19 "hundred" 84. */
  yearHundred?: string;
}

/** "twelve point seven five" rather than "twelve point seventy-five". */
const english: NumberWords = {
  ...en,
  toCardinal: value => {
    const [whole, fraction] = value.split('.');
    const digits = [...(fraction ?? '')].map(digit => en.toCardinal(digit));
    const point = digits.length > 0 ? ['point', ...digits] : [];
    return [en.toCardinal(whole), ...point].join(' ');
  },
};

const after = (word: string) => (number: string) => `${number} ${word}`;

const STYLES: Record<string, NumberStyle> = {
  ar: { words: ar, decimal: '.', percent: after('بالمئة') },
  cs: { words: cs, decimal: ',', percent: after('procent') },
  de: {
    words: de,
    decimal: ',',
    percent: after('Prozent'),
    yearHundred: 'hundert',
  },
  en: {
    words: english,
    decimal: '.',
    percent: after('percent'),
    ordinalSuffix: 'st|nd|rd|th',
  },
  es: {
    words: es,
    decimal: ',',
    percent: after('por ciento'),
    ordinalSuffix: '\\.?[ºª]',
  },
  fi: { words: fi, decimal: ',', percent: after('prosenttia') },
  fr: {
    words: fr,
    decimal: ',',
    percent: after('pour cent'),
    ordinalSuffix: 'er|re|ère|e|ème',
  },
  hi: { words: hi, decimal: '.', percent: after('प्रतिशत') },
  hu: { words: hu, decimal: ',', percent: after('százalék') },
  it: {
    words: it,
    decimal: ',',
    percent: after('per cento'),
    ordinalSuffix: '[ºª]',
  },
  nl: {
    words: nl,
    decimal: ',',
    percent: after('procent'),
    ordinalSuffix: 'e|de|ste',
  },
  pl: { words: pl, decimal: ',', percent: after('procent') },
  pt: {
    words: pt,
    decimal: ',',
    percent: after('por cento'),
    ordinalSuffix: '\\.?[ºª]',
  },
  ro: { words: ro, decimal: ',', percent: after('la sută') },
  ru: { words: ru, decimal: ',', percent: after('процентов') },
  sk: {
    words: { toCardinal: slovakCardinal },
    decimal: ',',
    percent: after('percent'),
  },
  sv: {
    words: sv,
    decimal: ',',
    percent: after('procent'),
    yearHundred: 'hundra',
  },
  tr: { words: tr, decimal: ',', percent: number => `yüzde ${number}` },
  uk: { words: uk, decimal: ',', percent: after('відсотків') },
  vi: { words: vi, decimal: ',', percent: after('phần trăm') },
};

const CURRENCIES: Record<string, string> = {
  $: 'USD',
  '€': 'EUR',
  '£': 'GBP',
  '¥': 'JPY',
  '₹': 'INR',
};

/** English only, where the symbol comes before "2.5 million". */
const SCALED_CURRENCIES: Record<string, string> = {
  $: 'dollars',
  '€': 'euros',
  '£': 'pounds',
  '¥': 'yen',
  '₹': 'rupees',
};

/** Longer runs of digits are phone numbers or codes, not quantities. */
const MAX_PLAIN_DIGITS = 6;

/** Converts Arabic-Indic, Persian and Devanagari digits. */
function toAsciiDigits(text: string): string {
  return text
    .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[०-९]/g, digit => String(digit.charCodeAt(0) - 0x0966));
}

/** Null when the language reads this year like any other number. */
function spellYear(year: number, style: NumberStyle): string | null {
  const { words, yearHundred } = style;
  const century = words.toCardinal(String(Math.floor(year / 100)));
  const rest = year % 100;
  const restWords = rest === 0 ? '' : words.toCardinal(String(rest));
  if (yearHundred && year < 2000) return century + yearHundred + restWords;
  if (words !== english || (year >= 2000 && year < 2010)) return null;
  if (rest === 0) return `${century} hundred`;
  return `${century} ${rest < 10 ? 'oh ' : ''}${restWords}`;
}

/** Spells a run of digits that has no marks in it. */
function spellDigits(digits: string, style: NumberStyle): string {
  const { toCardinal } = style.words;
  if (/^0\d/.test(digits) || digits.length > MAX_PLAIN_DIGITS) {
    return [...digits].map(digit => toCardinal(digit)).join(' ');
  }
  // Read as a year even when it isn't one: "twelve fifty birds" is still right.
  const year = /^(1[1-9]|20)\d\d$/.test(digits)
    ? spellYear(Number(digits), style)
    : null;
  return year ?? toCardinal(digits);
}

/** Matches one number, with thousands grouped and decimals the local way. */
function numberSource(decimal: '.' | ','): string {
  const end = '(?!\\d|[.,]\\d)';
  if (decimal === '.') {
    return `\\d{1,3}(?:[,\u00a0\u202f]\\d{3})+(?:\\.\\d+)?${end}|\\d+(?:\\.\\d+${end})?`;
  }
  return (
    `\\d{1,3}(?:(?:\\.\\d{3})+|(?:[ \u00a0\u202f]\\d{3})+)(?:,\\d+)?${end}|` +
    // "3.5" is too short to be a group of thousands.
    `\\d+(?:,\\d+${end}|\\.\\d{1,2}${end})?`
  );
}

/** "1.250,5" → "1250.5", given a comma as the decimal mark. */
function toPlainNumber(number: string, decimal: '.' | ','): string {
  const compact = number.replace(/[ \u00a0\u202f]/g, '');
  if (decimal === '.') return compact.replace(/,/g, '');
  if (/^\d+\.\d{1,2}$/.test(compact)) return compact;
  return compact.replace(/\./g, '').replace(',', '.');
}

/**
 * Writes the numbers in `text` out in words, for a voice that misreads digits.
 * Grammar that depends on the rest of the sentence, such as gender and case, is
 * not taken into account.
 */
export function spellNumbers(text: string, langCode: string): string {
  const style = STYLES[langCode];
  if (!style) return text;
  const { words, decimal, percent, ordinalSuffix } = style;
  const number = `(?<number>${numberSource(decimal)})`;

  const replace = (
    input: string,
    source: string,
    spell: (groups: Record<string, string>) => string,
  ) =>
    input.replace(new RegExp(source, 'gu'), (match, ...args) => {
      const groups = args[args.length - 1];
      const offset: number = args[args.length - 3];
      const rest = input.slice(offset + match.length);
      try {
        const spelled = spell(groups);
        // Keeps "MP3" and "10km" from running into the words.
        const before = /\p{L}$/u.test(input.slice(0, offset)) ? ' ' : '';
        return before + spelled + (/^\p{L}/u.test(rest) ? ' ' : '');
      } catch {
        return match; // too large, or a currency without a name here
      }
    });

  // A pause between the ends of a range, and between the parts of a code.
  let result = toAsciiDigits(text).replace(/(?<=\d)[-–](?=\d)/g, ', ');

  // Times. Whole hours leave out the minutes.
  result = replace(
    result,
    '(?<![\\d.:])(?<hour>\\d{1,2}):(?<minute>\\d\\d)(?![\\d:])',
    ({ hour, minute }) =>
      [hour, ...(minute === '00' ? [] : [minute])]
        .map(part => spellDigits(part, style))
        .join(' '),
  );

  // Dates and versions, such as 24.12.2026, but not 1.250.000.
  const grouped = decimal === ',' ? '(?!\\d{1,3}(?:\\.\\d{3})+(?![.\\d]))' : '';
  result = replace(
    result,
    `(?<![\\d.,])${grouped}(?<parts>\\d+(?:\\.\\d+){2,})(?!\\d)`,
    ({ parts }) =>
      parts
        .split('.')
        .map(part => spellDigits(part, style))
        .join(' '),
  );

  if (ordinalSuffix && words.toOrdinal) {
    const { toOrdinal } = words;
    result = replace(
      result,
      `(?<!\\d[.,]?)${number}(?:${ordinalSuffix})(?![\\p{L}\\p{N}])`,
      groups => toOrdinal(toPlainNumber(groups.number, decimal)),
    );
  }

  const space = '[ \u00a0\u202f]?';
  result = replace(
    result,
    `%${number}|${number.replace('number', 'before')}${space}%`,
    groups =>
      percent(
        words.toCardinal(
          toPlainNumber(groups.number ?? groups.before, decimal),
        ),
      ),
  );

  const symbols = `[${Object.keys(CURRENCIES).join('')}]`;
  // "$2.5 million" is two and a half million dollars, not "$2.50 million".
  result = result.replace(
    /([$€£¥₹]) ?([\d.,]+ (?:thousand|million|billion|trillion))\b/g,
    (_, symbol, amount) => `${amount} ${SCALED_CURRENCIES[symbol]}`,
  );
  result = replace(
    result,
    `(?<symbol>${symbols})${space}${number}|` +
      `${number.replace(
        'number',
        'before',
      )}${space}(?<after>${symbols})(?!\\d)`,
    ({ symbol, number: amount, before, after: symbolAfter }) => {
      const value = toPlainNumber(amount ?? before, decimal);
      if (!words.toCurrency) return words.toCardinal(value);
      const currency = CURRENCIES[symbol ?? symbolAfter];
      return words.toCurrency(value, { currency });
    },
  );

  const spellPlain = ({ number: raw }: Record<string, string>) =>
    /^\d+$/.test(raw)
      ? spellDigits(raw, style)
      : words.toCardinal(toPlainNumber(raw, decimal));

  if (langCode === 'en') {
    // Decades: "the 1990s".
    result = replace(result, `${number}['’]?s(?![\\p{L}\\p{N}])`, groups =>
      `${spellPlain(groups)}s`.replace(/ys$/, 'ies').replace(/xs$/, 'xes'),
    );
  }
  return replace(result, number, spellPlain);
}
