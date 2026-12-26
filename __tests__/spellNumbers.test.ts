import { spellNumbers } from '../src/services/tts/spellNumbers';

const CASES: Record<string, [written: string, spoken: string][]> = {
  en: [
    // The first four are ones that Supertonic was heard to misread.
    ['1,250 birds', 'one thousand two hundred fifty birds'],
    ['1250 birds', 'twelve fifty birds'],
    ['250 birds', 'two hundred fifty birds'],
    ['$45.99.', 'forty-five dollars and ninety-nine cents.'],
    ['2,750,000', 'two million seven hundred fifty thousand'],
    ['$2.5 million', 'two point five million dollars'],
    ['in 1984', 'in nineteen eighty-four'],
    ['in 1905', 'in nineteen oh five'],
    ['in 2005', 'in two thousand five'],
    ['the 1990s', 'the nineteen nineties'],
    ['12.05', 'twelve point zero five'],
    ['7% overall', 'seven percent overall'],
    ['the 21st', 'the twenty-first'],
    ['3:45 or 3:00', 'three forty-five or three'],
    ['pages 112–118', 'pages one hundred twelve, one hundred eighteen'],
    ['0142', 'zero one four two'],
    ['version 1.2.3', 'version one two three'],
    ['MP3, 10km', 'MP three, ten km'],
    ['1, 2 and 3.', 'one, two and three.'],
    ['no numbers', 'no numbers'],
  ],
  de: [
    ['1.250.000', 'eine Million zweihundertfünfzigtausend'],
    ['1984', 'neunzehnhundertvierundachtzig'],
    ['3,5 %', 'drei komma fünf Prozent'],
    ['3.5', 'drei komma fünf'],
  ],
  fr: [
    ['1 250 oiseaux', 'mille deux cent cinquante oiseaux'],
    ['le 1er mai', 'le premier mai'],
  ],
  sk: [
    ['1250', 'tisícdvestopäťdesiat'],
    ['2 000 000', 'dva milióny'],
    ['5 000 111', 'päť miliónov stojedenásť'],
    ['0', 'nula'],
  ],
  tr: [['%7', 'yüzde yedi']],
  hi: [['१२५०', 'एक हज़ार दो सौ पचास']],
};

describe.each(Object.entries(CASES))('in %s', (language, cases) => {
  it.each(cases)('reads %s as %s', (written, spoken) => {
    expect(spellNumbers(written, language)).toBe(spoken);
  });
});

it('leaves alone what it cannot spell', () => {
  expect(spellNumbers('1,250', 'ja')).toBe('1,250');
  const huge = `1${',000'.repeat(200)}`;
  expect(() => spellNumbers(huge, 'en')).not.toThrow();
});
