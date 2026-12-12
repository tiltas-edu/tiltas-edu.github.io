import { useState, type CSSProperties } from 'react';
import Bi from './Bi';
import { Stepper } from './FractionWall';
import { MAX_DEN, MAX_SIMPLE_DEN, addFractions, fmt, simplifySteps, simplifyText } from '../lib/fraction';
import { visualLt, type visual } from '../i18n/visual';

type Labels = (typeof visual)['ru' | 'en'];
type Lang = 'ru' | 'en';
const pct = (v: number, max: number) => `${(100 * v) / max}%`;
// Minor marks only while they stay apart on a phone.
const MAX_TICKS = 48;

interface Bar { from: number; to: number; text: string; cls: string }
// A number line from 0 to max with marks at every 1/den, coloured pieces above it and the whole numbers under it.
function NumberLine({ den, max, bars, label, mark }: { den: number; max: number; bars: Bar[]; label: string; mark?: { at: number; text: string } }) {
  const ticks = den * max <= MAX_TICKS ? Array.from({ length: den * max + 1 }, (_, i) => i) : [];
  return (
    <div className="nl" role="img" aria-label={label}>
      <div className="nl__bars">
        {bars.map((b, i) => (
          <span key={i} className={`nl__bar ${b.cls}`} style={{ left: pct(b.from, max), width: pct(b.to - b.from, max) }}>
            <span className="nl__lbl">{b.text}</span>
          </span>
        ))}
      </div>
      <div className="nl__axis">
        {ticks.map((i) => <span key={i} className={`nl__tick${i % den === 0 ? ' nl__tick--whole' : ''}`} style={{ left: pct(i / den, max) }} />)}
        {ticks.length === 0 && Array.from({ length: max + 1 }, (_, i) => <span key={i} className="nl__tick nl__tick--whole" style={{ left: pct(i, max) }} />)}
      </div>
      <div className="nl__nums">
        {Array.from({ length: max + 1 }, (_, i) => <span key={i} style={{ left: pct(i, max) }}>{i}</span>)}
      </div>
      {mark && <div className="nl__marks"><span className="nl__mark" style={{ left: pct(mark.at, max) }}>↑ {mark.text}</span></div>}
    </div>
  );
}

// Numerator over denominator with − / + buttons, as on the strips page.
function Pick({ a, n, setA, setN, maxDen, label, labels }: {
  a: number; n: number; setA: (v: number) => void; setN: (v: number) => void; maxDen: number; label: string; labels: Labels;
}) {
  return (
    <div className="fw__frac" role="group" aria-label={label}>
      <div className="fw__num">
        <span className="fw__big">{a}</span>
        <Stepper value={a} min={1} max={n} set={setA} label={`${label}: ${labels.numerator}`} />
      </div>
      <div className="fw__line" />
      <div className="fw__num">
        <span className="fw__big">{n}</span>
        <Stepper value={n} min={2} max={maxDen} set={(v) => { setN(v); if (a > v) setA(v); }} label={`${label}: ${labels.denominator}`} />
      </div>
    </div>
  );
}

export default function FractionLine({ lang, labels }: { lang: Lang; labels: Labels }) {
  const [a, setA] = useState(6);
  const [n, setN] = useState(8);
  const steps = simplifySteps(a, n);
  const last = steps.at(-1);
  const [p, q] = last ? [last.a, last.n] : [a, n];
  const st = simplifyText(a, n);

  const [x1, setX1] = useState(1);
  const [n1, setN1] = useState(2);
  const [x2, setX2] = useState(1);
  const [n2, setN2] = useState(4);
  const sum = addFractions(x1, n1, x2, n2);
  const max = sum.s > sum.d ? 2 : 1;
  const mixed = sum.q > 1 && sum.p > sum.q ? ` = ${Math.floor(sum.p / sum.q)} ${sum.p % sum.q}/${sum.q}` : '';
  const result = `${fmt(sum.p, sum.q)}${mixed}`;

  return (
    <div className="fw">
      <h2><span lang="lt">{visualLt.simplify}</span> <span className="native note">({labels.simplify})</span></h2>
      <Bi as="p" lt={visualLt.simplifyHow} native={labels.simplifyHow} />
      <div className="fw__top">
        <Pick a={a} n={n} setA={setA} setN={setN} maxDen={MAX_SIMPLE_DEN} label={labels.simplify} labels={labels} />
        <div className="fw__about" aria-live="polite">
          <p className="fw__eq">
            {fmt(a, n)}
            {steps.map((s, i) => <span key={i}> <span className="nl__by">→ : {s.by} →</span> {fmt(s.a, s.n)}</span>)}
          </p>
          <Bi as="p" lt={st.lt} native={st[lang]} />
        </div>
      </div>
      <div className="nl-pair" style={{ '--at': a / n } as CSSProperties}>
        {/* One dashed line through both points: simplifying does not move the fraction. */}
        {steps.length > 0 && <span className="nl-pair__guide" aria-hidden="true" />}
        <NumberLine den={n} max={1} label={`${fmt(a, n)}`}
          bars={[{ from: 0, to: a / n, text: fmt(a, n), cls: 'nl__bar--a' }]} />
        {steps.length > 0 && (
          <>
            <p className="note nl-pair__same"><span lang="lt">{visualLt.sameSpot}</span> <span className="native">({labels.sameSpot})</span></p>
            <NumberLine den={q} max={1} label={`${fmt(a, n)} = ${fmt(p, q)}`}
              bars={[{ from: 0, to: p / q, text: fmt(p, q), cls: 'nl__bar--a' }]} />
          </>
        )}
      </div>

      <h2><span lang="lt">{visualLt.addFr}</span> <span className="native note">({labels.addFr})</span></h2>
      <Bi as="p" lt={visualLt.addHow} native={labels.addHow} />
      <div className="fw__top nl-sum">
        <Pick a={x1} n={n1} setA={setX1} setN={setN1} maxDen={MAX_DEN} label={labels.firstFr} labels={labels} />
        <span className="fw__big" aria-hidden="true">+</span>
        <Pick a={x2} n={n2} setA={setX2} setN={setN2} maxDen={MAX_DEN} label={labels.secondFr} labels={labels} />
        <p className="fw__eq" aria-live="polite">
          <span className="sr-only">{labels.sum}: </span>= {result}
        </p>
      </div>
      <NumberLine den={sum.d} max={max} label={`${fmt(x1, n1)} + ${fmt(x2, n2)} = ${result}`}
        bars={[
          { from: 0, to: sum.x / sum.d, text: fmt(x1, n1), cls: 'nl__bar--a' },
          { from: sum.x / sum.d, to: sum.s / sum.d, text: `+${fmt(x2, n2)}`, cls: 'nl__bar--b' },
        ]} mark={{ at: sum.s / sum.d, text: result }} />
      <ol className="nl-steps">
        {sum.lines.map((l, i) => <li key={i}><Bi lt={l.lt} native={l[lang]} /></li>)}
      </ol>
      <div className="callout callout--hint"><Bi lt={visualLt.lineTip} native={labels.lineTip} /></div>
    </div>
  );
}
