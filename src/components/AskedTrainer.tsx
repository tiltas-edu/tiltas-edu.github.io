import { useEffect, useMemo, useState } from 'react';
import Icon from './Icon';
import TapText from './TapText';
import type { Entry, Token } from '../lib/lookup';
import { loadAsked, markAsked, pickRound, unitChoices, whatChoices } from '../lib/asked';
import { markDay } from '../lib/achievements';
import { markRound } from '../lib/today';

export interface AskedItem {
  id: string;
  href: string;
  tokens: Token[];
  entries: Entry[];
  say?: string;
  translation: string;
  what: string;
  traps: { text: string; hint: string }[];
  unit?: string;
  units: string[];
  unitHint?: string;
}

interface Props {
  items: AskedItem[];
  lang: 'ru' | 'en';
  total: number;
  myWordsHref: string;
  tapLabels: { tapHint: string; inTasks: string; add: string; added: string; remove: string; open: string; close: string; listen: string; listenTask: string; stop: string };
  labels: {
    what: string; unit: string; unitHint: string; of: string; next: string; done: string; doneLead: string; again: string;
    solve: string; correct: string; showTranslation: string; options: string;
  };
}

const ROUND = 10;

// "What is asked?": a round of tasks; for each, first what the question asks (the right meaning among typical
// traps), then the unit of the answer. A wrong pick shows a calm hint and stays greyed; nothing is counted.
export default function AskedTrainer({ items, lang, total, myWordsHref, tapLabels, labels }: Props) {
  const [round, setRound] = useState<string[]>([]);
  const [at, setAt] = useState(0);
  const [step, setStep] = useState<'what' | 'unit' | 'done'>('what');
  const [tried, setTried] = useState<string[]>([]);
  const [hint, setHint] = useState<string | null>(null);
  const [clean, setClean] = useState(true);
  const [score, setScore] = useState(0);

  const start = () => {
    setRound(pickRound(items.map((x) => x.id), loadAsked(), ROUND));
    setAt(0); setScore(0); next('what');
  };
  const next = (s: 'what' | 'unit' | 'done', keepClean = false) => {
    setStep(s); setTried([]); setHint(null);
    if (!keepClean) setClean(true);
  };
  useEffect(start, []); // eslint-disable-line react-hooks/exhaustive-deps

  const item = items.find((x) => x.id === round[at]);
  const whats = useMemo(() => (item ? whatChoices(item.what, item.traps, item.id) : []), [item]);
  const units = useMemo(() => (item?.unit ? unitChoices(item.units, item.id) : []), [item]);
  if (!round.length) return null;

  if (at >= round.length) {
    return (
      <div className="goal pop">
        <h2>{labels.done.replace('{n}', String(score)).replace('{total}', String(round.length))}</h2>
        <p className="note">{labels.doneLead}</p>
        <button type="button" className="btn" onClick={start}><Icon name="flip" /> {labels.again}</button>
      </div>
    );
  }
  if (!item) return null;

  // Both steps right at the first try: remembered for the medal.
  const finish = (ok: boolean) => {
    next('done', true);
    markDay();
    // The last task of the round: the step of "For today" is done.
    if (at === round.length - 1) markRound();
    if (ok) { setScore((n) => n + 1); markAsked(item.id); }
    window.dispatchEvent(new Event('tiltas:asked'));
  };

  const pickWhat = (c: { text: string; hint: string | null }) => {
    if (c.hint !== null) { setTried((t) => [...t, c.text]); setHint(c.hint); setClean(false); return; }
    if (item.unit) next('unit', true);
    else finish(clean);
  };
  const pickUnit = (u: string) => {
    if (u !== item.unit) { setTried((t) => [...t, u]); setHint(item.unitHint ?? labels.unitHint); setClean(false); return; }
    finish(clean);
  };

  // A tried trap stays visible but greyed, so the child sees what was ruled out.
  const options = (list: string[], onPick: (s: string) => void, isLt: boolean) => (
    <div className="choices" role="group" aria-label={labels.options}>
      {list.map((c) => (
        <button key={c} type="button" lang={isLt ? 'lt' : undefined} className={`choice${tried.includes(c) ? ' choice--off' : ''}`}
          disabled={tried.includes(c)} onClick={() => onPick(c)}>{c}</button>
      ))}
    </div>
  );

  return (
    <div className="asked">
      <p className="note">{labels.of.replace('{n}', String(at + 1)).replace('{total}', String(round.length))}</p>
      <TapText key={item.id} tokens={item.tokens} entries={item.entries} say={item.say} lang={lang} total={total} myWordsHref={myWordsHref} labels={tapLabels} />
      <details key={`tr-${item.id}`} className="reveal">
        <summary>{labels.showTranslation}</summary>
        <p className="task-tr">{item.translation}</p>
      </details>

      <h2>{labels.what}</h2>
      {step === 'what'
        ? options(whats.map((c) => c.text), (s) => pickWhat(whats.find((c) => c.text === s)!), false)
        : <p className="callout callout--ok"><Icon name="check" /> {item.what}</p>}

      {item.unit && step !== 'what' && (
        <>
          <h2>{labels.unit}</h2>
          {step === 'unit'
            ? options(units, pickUnit, true)
            : <p className="callout callout--ok"><Icon name="check" /> <span lang="lt">{item.unit}</span></p>}
        </>
      )}

      <div aria-live="polite">
        {hint && step !== 'done' && <p className="callout callout--hint"><Icon name="bulb" /> {hint}</p>}
        {step === 'done' && (
          <div className="row pop">
            <strong>{labels.correct}</strong>
            <button type="button" className="btn" onClick={() => { setAt((n) => n + 1); next('what'); }}>{labels.next}</button>
            <a className="btn btn--soft" href={item.href}>{labels.solve}</a>
          </div>
        )}
      </div>
    </div>
  );
}
