import { useEffect, useState } from 'react';
import Icon from './Icon';
import Bi from './Bi';
import SpeakButton from './SpeakButton';
import { Stepper } from './FractionWall';
import { FIELD, START, area, biggest, judge, perimeter, plotRound, plots, type Plot, type PlotOrder } from '../lib/plot';
import { markDay } from '../lib/achievements';

interface Props {
  lang: 'ru' | 'en';
  labels: {
    of: string; build: string; best: string; length: string; width: string; check: string; field: string; sum: string; more: string; less: string;
    half: string; found: string; bigger: string; biggest: string; all: string; square: string; noSquare: string; next: string; done: string;
    again: string; listen: string;
  };
}
type Step = 'build' | 'best' | 'over';
// One metre of the field, in the units of the drawing.
const M = 10;

// "Plot to order": set the length and the width so that the perimeter fits, then look for the biggest area.
export default function PlotGame({ lang, labels }: Props) {
  const [round, setRound] = useState<PlotOrder[]>([]);
  const [at, setAt] = useState(0);
  const [plot, setPlot] = useState<Plot>(START);
  const [step, setStep] = useState<Step>('build');
  // The last plot checked: the hint is about it, also after the sides have changed.
  const [checked, setChecked] = useState<Plot | null>(null);
  const [misses, setMisses] = useState(0);
  const [score, setScore] = useState(0);

  const reset = () => { setPlot(START); setStep('build'); setChecked(null); setMisses(0); };
  const start = () => { setRound(plotRound()); setAt(0); setScore(0); reset(); };
  useEffect(start, []);

  if (!round.length) return null;
  if (at >= round.length) {
    return (
      <div className="goal pop">
        <h2>{labels.done.replace('{n}', String(score)).replace('{total}', String(round.length))}</h2>
        <button type="button" className="btn" onClick={start}><Icon name="flip" /> {labels.again}</button>
      </div>
    );
  }

  const { per, place } = round[at];
  const over = step === 'over';
  const fill = (text: string) => text.replace('{p}', String(per)).replace('{half}', String(per / 2)).replace('{place}', place[lang]);

  const check = () => {
    const result = judge(plot, per);
    setChecked(plot);
    if (result === 'perimeter') { setMisses((n) => n + 1); return; }
    if (step === 'build' && misses === 0) setScore((n) => n + 1);
    if (result === 'smaller') { setStep('best'); return; }
    setStep('over');
    markDay();
    window.dispatchEvent(new Event('tiltas:asked'));
  };

  const { length: l, width: w } = plot;
  const side = (key: keyof Plot, lt: string, native: string) => (
    <div className="plot__side">
      <span><span lang="lt">{lt}</span> <span className="native note">({native})</span></span>
      <strong className="plot__m">{plot[key]} m</strong>
      <Stepper value={plot[key]} min={1} max={FIELD[key]} set={(v) => setPlot({ ...plot, [key]: v })} label={native} />
    </div>
  );
  const sum = (p: Plot) => `${p.length} + ${p.width} + ${p.length} + ${p.width} = ${perimeter(p)} m`.replaceAll(' ', '\u00a0');
  const times = (p: Plot) => `${p.length} · ${p.width} = ${area(p)} m²`.replaceAll(' ', '\u00a0');

  return (
    <div className="game">
      <p className="note">{labels.of.replace('{n}', String(at + 1)).replace('{total}', String(round.length))}</p>
      <div className="plot__ask" aria-live="polite">
        {step === 'build'
          ? <Bi as="p" lt={`${place.lt} perimetras – ${per} m. Koks gali būti jo ilgis ir plotis?`} native={fill(labels.build)} />
          : <Bi as="p" lt={`Perimetras tas pats – ${per} m. Koks didžiausias gali būti plotas?`} native={fill(labels.best)} />}
      </div>
      <svg className="plot__field" viewBox={`-1 -1 ${FIELD.length * M + 2} ${FIELD.width * M + 2}`} role="img"
        aria-label={labels.field.replace('{l}', String(l)).replace('{w}', String(w))}>
        <rect className="plot__land" width={l * M} height={w * M} />
        <path className="plot__grid" d={[
          ...Array.from({ length: FIELD.length + 1 }, (_, i) => `M${i * M} 0V${FIELD.width * M}`),
          ...Array.from({ length: FIELD.width + 1 }, (_, i) => `M0 ${i * M}H${FIELD.length * M}`),
        ].join('')} />
        <rect className="plot__fence" width={l * M} height={w * M} />
      </svg>

      {!over && (
        <>
          <div className="plot__sides">
            {side('length', 'ilgis', labels.length)}
            {side('width', 'plotis', labels.width)}
          </div>
          <button type="button" className="btn" onClick={check}>{labels.check}</button>
        </>
      )}

      <div className="plot__say" aria-live="polite">
        {checked && !over && (judge(checked, per) === 'perimeter' ? (
          <div className="callout callout--hint">
            <p><Icon name="bulb" /> {labels.sum} {sum(checked)}. {fill(perimeter(checked) < per ? labels.more : labels.less)}</p>
            {misses > 1 && <p>{fill(labels.half)}</p>}
          </div>
        ) : (
          <div className="callout callout--ok">
            <p><Icon name="check" /> {labels.found} {sum(checked)}.</p>
            <p><span lang="lt">Plotas</span>: {times(checked)}. {labels.bigger}</p>
          </div>
        ))}
        {over && (
          <div className="pop">
            <div className="callout callout--ok">
              <p><Icon name="check" /> <strong>{labels.biggest}</strong> {times(plot)}.</p>
              <p>{per % 4 === 0 ? labels.square : labels.noSquare}</p>
            </div>
            <p>{fill(labels.all)}</p>
            <ul className="plot__all">
              {plots(per).map((p) => (
                <li key={p.width} className={area(p) === biggest(per) ? 'on' : ''}>
                  <svg viewBox={`0 0 ${FIELD.length} ${p.width}`} aria-hidden="true"><rect width={p.length} height={p.width} /></svg>
                  <span>{times(p)}</span>
                </li>
              ))}
            </ul>
            <button type="button" className="btn" onClick={() => { setAt(at + 1); reset(); }}>{labels.next}</button>
          </div>
        )}
      </div>
      <div className="plot__words">
        {['perimetras', 'plotas', 'ilgis', 'plotis'].map((x) => (
          <span key={x}><SpeakButton word={x} label={labels.listen} /> <span lang="lt">{x}</span></span>
        ))}
      </div>
    </div>
  );
}
