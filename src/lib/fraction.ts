// Fraction strips for grades 2–4: names, equal fractions and a part of a number. Pure, tested in fraction.test.ts.
import type { Lang, Tri } from './units';

export const MAX_DEN = 10;
export const MAX_WHOLE = 60; // part of a number: dots stay countable

const CARD = {
  lt: ['', 'viena', 'dvi', 'trys', 'keturios', 'penkios', 'šešios', 'septynios', 'aštuonios', 'devynios', 'dešimt'],
  ru: ['', 'одна', 'две', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять', 'десять'],
  en: ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'],
};
// Denominator: after 1, after 2–9, after 10.
const ORD = {
  lt: {
    one: ['', '', 'antroji', 'trečioji', 'ketvirtoji', 'penktoji', 'šeštoji', 'septintoji', 'aštuntoji', 'devintoji', 'dešimtoji'],
    few: ['', '', 'antrosios', 'trečiosios', 'ketvirtosios', 'penktosios', 'šeštosios', 'septintosios', 'aštuntosios', 'devintosios', 'dešimtosios'],
    many: ['', '', 'antrųjų', 'trečiųjų', 'ketvirtųjų', 'penktųjų', 'šeštųjų', 'septintųjų', 'aštuntųjų', 'devintųjų', 'dešimtųjų'],
  },
  ru: {
    one: ['', '', 'вторая', 'третья', 'четвёртая', 'пятая', 'шестая', 'седьмая', 'восьмая', 'девятая', 'десятая'],
    few: ['', '', 'вторых', 'третьих', 'четвёртых', 'пятых', 'шестых', 'седьмых', 'восьмых', 'девятых', 'десятых'],
    many: ['', '', 'вторых', 'третьих', 'четвёртых', 'пятых', 'шестых', 'седьмых', 'восьмых', 'девятых', 'десятых'],
  },
  en: {
    one: ['', '', 'half', 'third', 'quarter', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'],
    few: ['', '', 'halves', 'thirds', 'quarters', 'fifths', 'sixths', 'sevenths', 'eighths', 'ninths', 'tenths'],
    many: ['', '', 'halves', 'thirds', 'quarters', 'fifths', 'sixths', 'sevenths', 'eighths', 'ninths', 'tenths'],
  },
};
const EVERYDAY: Record<string, Tri> = {
  '1/2': { lt: 'pusė', ru: 'половина', en: 'a half' },
  '1/4': { lt: 'ketvirtis', ru: 'четверть', en: 'a quarter' },
};
const WHOLE: Tri = { lt: 'vienetas (visa juosta)', ru: 'единица (вся полоска)', en: 'one whole (the whole strip)' };

// "trys ketvirtosios", "три четвёртых", "three quarters".
export function name(lang: Lang, a: number, n: number) {
  if (n === 1) return a === 1 ? WHOLE[lang] : String(a);
  const form = a === 1 ? 'one' : a < 10 ? 'few' : 'many';
  const base = `${CARD[lang][a]} ${ORD[lang][form][n]}`;
  const everyday = EVERYDAY[`${a}/${n}`];
  if (everyday) return `${base} (${everyday[lang]})`;
  return a === n ? `${base} = 1` : base;
}

// Every other strip with an edge at the same place: 1/2 = 2/4 = 3/6 = 4/8 = 5/10.
export function equal(a: number, n: number): [number, number][] {
  const out: [number, number][] = [];
  for (let m = 1; m <= MAX_DEN; m++) if (m !== n && (a * m) % n === 0) out.push([(a * m) / n, m]);
  return out;
}

export function compare(a: number, n: number, b: number, m: number) {
  return Math.sign(a * m - b * n);
}

export function partOf(whole: number, a: number, n: number): Tri {
  if (whole % n !== 0) {
    const lo = Math.floor(whole / n) * n;
    const hi = lo + n;
    const near = lo > 0 ? `${lo}, ${hi}` : String(hi);
    return {
      lt: `${whole} į ${n} lygias dalis be liekanos nepadalinsi. Imk, pavyzdžiui, ${near}.`,
      ru: `${whole} не делится на ${n} равных частей без остатка. Возьми, например, ${near}.`,
      en: `${whole} does not split into ${n} equal parts. Try ${near}.`,
    };
  }
  const each = whole / n;
  const r = each * a;
  const tail = (one: string) => (a === 1 ? '' : ` ${each} · ${a} = ${r}${one}`);
  return {
    lt: `${a}/${n} skaičiaus ${whole}: ${whole} : ${n} = ${each} – tai viena dalis.${tail('.')}`,
    ru: `${a}/${n} от ${whole}: ${whole} : ${n} = ${each} — это одна часть.${tail('.')}`,
    en: `${a}/${n} of ${whole}: ${whole} : ${n} = ${each} is one part.${tail('.')}`,
  };
}

// "The strip is split into 4 equal parts, we take 3."
export function meaning(a: number, n: number): Tri {
  if (n === 1) return { lt: 'Visa juosta – vienetas.', ru: 'Вся полоска — единица.', en: 'The whole strip is one.' };
  const lt = new Intl.PluralRules('lt').select(n) === 'few' ? 'lygias dalis' : 'lygių dalių';
  const ru = new Intl.PluralRules('ru').select(n) === 'few' ? 'равные части' : 'равных частей';
  return {
    lt: `Juosta padalyta į ${n} ${lt}, imame ${a}.`,
    ru: `Полоска разделена на ${n} ${ru}, берём ${a}.`,
    en: `The strip is split into ${n} equal parts, we take ${a}.`,
  };
}

// ── Simplifying and adding (the number line page). ──
export const MAX_SIMPLE_DEN = 24;

export function gcd(a: number, b: number): number {
  while (b) [a, b] = [b, a % b];
  return a;
}
export function lcm(a: number, b: number) {
  return (a / gcd(a, b)) * b;
}
/** "3/4", or "1" / "2" when the denominator is 1. */
export function fmt(a: number, n: number) {
  return n === 1 ? String(a) : `${a}/${n}`;
}

export interface Step { by: number; a: number; n: number }
// Divide by the smallest common prime each time, so the chain is easy to follow: 12/18 → :2 → 6/9 → :3 → 2/3.
export function simplifySteps(a: number, n: number): Step[] {
  const out: Step[] = [];
  let x = a;
  let y = n;
  for (let p = 2; p <= Math.min(x, y); ) {
    if (x % p === 0 && y % p === 0) {
      x /= p;
      y /= p;
      out.push({ by: p, a: x, n: y });
    } else p++;
  }
  return out;
}

export function simplifyText(a: number, n: number): Tri {
  const g = gcd(a, n);
  if (g === 1) {
    return {
      lt: `${a}/${n} suprastinti negalima: skaitiklis ir vardiklis neturi bendro daliklio, didesnio už 1.`,
      ru: `${a}/${n} не сокращается: у числителя и знаменателя нет общего делителя больше 1.`,
      en: `${a}/${n} cannot be simplified: the numerator and the denominator have no common divisor greater than 1.`,
    };
  }
  const r = fmt(a / g, n / g);
  return {
    lt: `Didžiausias bendrasis daliklis – ${g}. ${a} : ${g} = ${a / g}, ${n} : ${g} = ${n / g}. Taigi ${a}/${n} = ${r}.`,
    ru: `Наибольший общий делитель — ${g}. ${a} : ${g} = ${a / g}, ${n} : ${g} = ${n / g}. Значит, ${a}/${n} = ${r}.`,
    en: `The greatest common divisor is ${g}. ${a} : ${g} = ${a / g}, ${n} : ${g} = ${n / g}. So ${a}/${n} = ${r}.`,
  };
}

export interface Sum {
  /** Common denominator and the two numerators over it. */
  d: number; x: number; y: number;
  /** The sum over d, then simplified (p/q). */
  s: number; p: number; q: number;
  lines: Tri[];
}
// a/n + b/m, explained the way a pupil writes it: common denominator, add the numerators, simplify, whole part.
export function addFractions(a: number, n: number, b: number, m: number): Sum {
  const d = lcm(n, m);
  const x = a * (d / n);
  const y = b * (d / m);
  const s = x + y;
  const g = gcd(s, d);
  const p = s / g;
  const q = d / g;
  const lines: Tri[] = [];
  if (n === m) {
    lines.push({
      lt: `Vardikliai vienodi – sudedame skaitiklius, vardiklis lieka tas pats: ${a}/${n} + ${b}/${n} = ${s}/${d}.`,
      ru: `Знаменатели одинаковые — складываем числители, знаменатель остаётся тем же: ${a}/${n} + ${b}/${n} = ${s}/${d}.`,
      en: `Same denominators: add the numerators, the denominator stays: ${a}/${n} + ${b}/${n} = ${s}/${d}.`,
    });
  } else {
    lines.push({
      lt: `Vardikliai skirtingi. Bendras vardiklis – ${d}: mažiausias skaičius, kuris dalijasi ir iš ${n}, ir iš ${m}.`,
      ru: `Знаменатели разные. Общий знаменатель — ${d}: самое маленькое число, которое делится и на ${n}, и на ${m}.`,
      en: `Different denominators. The common denominator is ${d}: the smallest number that divides by both ${n} and ${m}.`,
    });
    const k = (f: number, den: number, top: number) =>
      d === den ? `${f}/${den}` : `${f}/${den} → · ${d / den} → ${top}/${d}`;
    const both = `${k(a, n, x)}; ${k(b, m, y)}.`;
    lines.push({
      lt: `Skaitiklį ir vardiklį dauginame iš to paties skaičiaus: ${both}`,
      ru: `Числитель и знаменатель умножаем на одно и то же число: ${both}`,
      en: `Multiply the numerator and the denominator by the same number: ${both}`,
    });
    lines.push({
      lt: `Dabar dalys vienodos: ${x}/${d} + ${y}/${d} = ${s}/${d}.`,
      ru: `Теперь доли одинаковые: ${x}/${d} + ${y}/${d} = ${s}/${d}.`,
      en: `Now the parts are the same: ${x}/${d} + ${y}/${d} = ${s}/${d}.`,
    });
  }
  if (g > 1) {
    lines.push({
      lt: `Suprastiname (dalijame iš ${g}): ${s}/${d} = ${fmt(p, q)}.`,
      ru: `Сокращаем (делим на ${g}): ${s}/${d} = ${fmt(p, q)}.`,
      en: `Simplify (divide by ${g}): ${s}/${d} = ${fmt(p, q)}.`,
    });
  }
  if (q > 1 && p > q) {
    const w = Math.floor(p / q);
    const r = `${w} ${p % q}/${q}`;
    lines.push({
      lt: `Tai daugiau už 1: ${p}/${q} = ${r} (mišrusis skaičius).`,
      ru: `Это больше 1: ${p}/${q} = ${r} (смешанное число).`,
      en: `That is more than 1: ${p}/${q} = ${r} (a mixed number).`,
    });
  }
  return { d, x, y, s, p, q, lines };
}
