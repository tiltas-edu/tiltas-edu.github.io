import { useEffect, useState } from 'react';
import Icon from './Icon';
import Bi from './Bi';
import { name } from '../lib/fraction';
import { orderRound, smallest, type Card, type OrderSet, type Rule } from '../lib/order';
import { markDay } from '../lib/achievements';

interface Props {
  labels: {
    of: string; task: string; placed: string; left: string; smaller: string; correct: string; next: string; done: string; again: string;
    rules: Record<Exclude<Rule, 'units'>, string>;
  };
}

// "From small to big": four quantities or fractions, tapped one by one, the smallest first.
export default function OrderGame({ labels }: Props) {
  const [round, setRound] = useState<OrderSet[]>([]);
  const [at, setAt] = useState(0);
  const [placed, setPlaced] = useState<Card[]>([]);
  // The last card tapped too early.
  const [early, setEarly] = useState<Card | null>(null);
  const [clean, setClean] = useState(true);
  const [score, setScore] = useState(0);

  const reset = () => { setPlaced([]); setEarly(null); setClean(true); };
  const start = () => { setRound(orderRound()); setAt(0); setScore(0); reset(); };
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

  const set = round[at];
  const left = set.cards.filter((c) => !placed.includes(c));
  const over = left.length === 0;

  const tap = (c: Card) => {
    if (c !== smallest(left)) { setEarly(c); setClean(false); return; }
    setEarly(null);
    const now = [...placed, c];
    // The last card has only one place: it goes there by itself.
    const rest = left.filter((x) => x !== c);
    setPlaced(rest.length === 1 ? [...now, ...rest] : now);
    if (rest.length > 1) return;
    markDay();
    if (clean) setScore((n) => n + 1);
    window.dispatchEvent(new Event('tiltas:asked'));
  };

  const face = (c: Card) => (
    <span>
      <strong className="order__big">{c.text}</strong>
      {c.frac && <span className="order__name" lang="lt">{name('lt', ...c.frac)}</span>}
    </span>
  );
  // How much of the strip a fraction takes: the picture says it without words.
  const strip = (c: Card) => c.frac && (
    <span className="order__strip" aria-hidden="true">
      {Array.from({ length: c.frac[1] }, (_, i) => <span key={i} className={i < c.frac![0] ? 'on' : ''} />)}
    </span>
  );

  return (
    <div className="game">
      <p className="note">{labels.of.replace('{n}', String(at + 1)).replace('{total}', String(round.length))}</p>
      <Bi as="p" lt="Pradėk nuo mažiausio." native={labels.task} />

      {placed.length > 0 && (
        <ol className="order" aria-label={labels.placed}>
          {placed.map((c) => (
            <li key={c.text}>
              {face(c)}
              {over && c.same && c.same !== c.text && <span className="note">= {c.same}</span>}
              {over && strip(c)}
            </li>
          ))}
        </ol>
      )}

      {!over && (
        <div className="choices order-cards" role="group" aria-label={labels.left}>
          {left.map((c) => <button key={c.text} type="button" className="choice" onClick={() => tap(c)}>{face(c)}</button>)}
        </div>
      )}

      <div aria-live="polite">
        {early && (
          <div className="callout callout--hint">
            <p><Icon name="bulb" /> {labels.smaller.replace('{x}', early.text)}</p>
            {set.rule === 'units'
              ? <p>{set.fact}{early.same !== early.text && <>; {early.text} = {early.same}</>}</p>
              : (
                <>
                  <p>{labels.rules[set.rule]}</p>
                  {left.map((c) => <p key={c.text} className="order__row"><strong>{c.text}</strong> {strip(c)}</p>)}
                </>
              )}
          </div>
        )}
        {over && (
          <div className="row pop">
            <strong>{labels.correct}</strong>
            <button type="button" className="btn" onClick={() => { setAt(at + 1); reset(); }}>{labels.next}</button>
          </div>
        )}
      </div>
    </div>
  );
}
