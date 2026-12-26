const UNITS =
  'nula jeden dva tri štyri päť šesť sedem osem deväť desať jedenásť dvanásť trinásť štrnásť pätnásť šestnásť sedemnásť osemnásť devätnásť'.split(
    ' ',
  );
const TENS =
  '- - dvadsať tridsať štyridsať päťdesiat šesťdesiat sedemdesiat osemdesiat deväťdesiat'.split(
    ' ',
  );

/** Forms for one, for two to four, and for five or more. */
const SCALES: [size: number, two: string, forms: [string, string, string]][] = [
  [1_000_000_000, 'dve', ['miliarda', 'miliardy', 'miliárd']],
  [1_000_000, 'dva', ['milión', 'milióny', 'miliónov']],
];

/** What precedes "sto" and "tisíc": nothing for one, and "dve" for two. */
function countPrefix(count: number): string {
  if (count === 1) return '';
  return count === 2 ? 'dve' : below1000(count);
}

function below1000(value: number): string {
  const hundreds = Math.floor(value / 100);
  const rest = value % 100;
  let words = '';
  if (hundreds > 0) {
    words += countPrefix(hundreds);
    words += 'sto';
  }
  if (rest >= 20) {
    words += TENS[Math.floor(rest / 10)];
    if (rest % 10 > 0) words += UNITS[rest % 10];
  } else if (rest > 0) {
    words += UNITS[rest];
  }
  return words;
}

function integer(value: number): string {
  if (value === 0) return UNITS[0];
  const words: string[] = [];
  for (const [size, two, [one, few, many]] of SCALES) {
    const count = Math.floor(value / size);
    value %= size;
    if (count === 1) words.push(one);
    else if (count === 2) words.push(two, few);
    else if (count > 0) words.push(integer(count), count < 5 ? few : many);
  }
  const thousands = Math.floor(value / 1000);
  let rest = '';
  if (thousands > 0) {
    rest += countPrefix(thousands);
    rest += 'tisíc';
  }
  rest += below1000(value % 1000);
  if (rest) words.push(rest);
  return words.join(' ');
}

/** Spells a number such as "1250.5" in Slovak, which n2words doesn't cover. */
export function slovakCardinal(number: string): string {
  const [whole, fraction] = number.split('.');
  if (Number(whole) >= 1e12) throw new RangeError(`Too large: ${number}`);
  const words = integer(Number(whole));
  if (!fraction) return words;
  const digits = [...fraction].map(digit => UNITS[Number(digit)]);
  return `${words} celých ${digits.join(' ')}`;
}
