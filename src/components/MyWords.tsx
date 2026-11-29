import { useEffect, useState } from 'react';
import Icon from './Icon';
import { answer, dueWords, isKnown, loadWords, putWord, removeWord, stage, type MyWord } from '../lib/mywords';

interface Props {
  lang: 'ru' | 'en';
  tasksHref: string;
  labels: {
    empty: string; openTasks: string; total: string; due: string; known: string;
    start: string; flip: string; know: string; notYet: string; card: string; doneToday: string; nextTime: string;
    list: string; remove: string; stage_new: string; stage_learning: string; stage_known: string;
  };
}

// Review of the words tapped in task texts: due cards one by one, then the whole list.
export default function MyWords({ lang, tasksHref, labels }: Props) {
  const [all, setAll] = useState<MyWord[] | null>(null);
  const [queue, setQueue] = useState<MyWord[] | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const sync = () => setAll(Object.values(loadWords()).sort((a, b) => b.added - a.added));
    sync();
    window.addEventListener('tiltas:words', sync);
    window.addEventListener('storage', sync);
    return () => { window.removeEventListener('tiltas:words', sync); window.removeEventListener('storage', sync); };
  }, []);

  if (!all) return null;
  if (all.length === 0) {
    return (
      <div className="callout callout--hint">
        <p><Icon name="bulb" /> {labels.empty}</p>
        <a className="btn" href={tasksHref}><Icon name="tasks" /> {labels.openTasks}</a>
      </div>
    );
  }

  const now = Date.now();
  const due = dueWords(all, now);
  const known = all.filter(isKnown).length;

  const next = (ok: boolean) => {
    const w = queue![0];
    putWord(answer(w, ok, Date.now()));
    setFlipped(false);
    setTick((n) => n + 1);
    setQueue(queue!.slice(1));
  };

  let session = null;
  if (queue && queue.length > 0) {
    const w = queue[0];
    const flip = () => setFlipped((f) => !f);
    session = (
      <div>
        <div className="note" aria-live="polite">{labels.card}: {queue.length}</div>
        <div key={tick} className="flash pop" role="button" tabIndex={0} aria-label={labels.flip} onClick={flip}
          onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && (e.preventDefault(), flip())}>
          {flipped ? <div><strong>{w[lang]}</strong><small lang="lt">{w.lemma}</small></div> : <div lang="lt">{w.lemma}</div>}
        </div>
        <div className="row">
          <button className="btn btn--soft" onClick={flip}><Icon name="flip" /> {labels.flip}</button>
          <button className="btn btn--soft" onClick={() => next(false)}>{labels.notYet}</button>
          <button className="btn" onClick={() => next(true)}><Icon name="check" /> {labels.know}</button>
        </div>
      </div>
    );
  } else if (queue) {
    session = <p className="callout callout--ok"><Icon name="party" /> {labels.doneToday}</p>;
  }

  return (
    <>
      <section className="stats">
        <div className="stat"><strong>{all.length}</strong><span>{labels.total}</span></div>
        <div className="stat stat--review"><strong>{due.length}</strong><span>{labels.due}</span></div>
        <div className="stat stat--done"><strong>{known}</strong><span>{labels.known}</span></div>
      </section>

      {session ?? (due.length > 0
        ? <button className="btn" onClick={() => setQueue(due)}><Icon name="flip" /> {labels.start}</button>
        : <p className="callout callout--ok"><Icon name="check" /> {labels.nextTime}</p>)}

      <h2>{labels.list}</h2>
      <ul className="my-words">
        {all.map((w) => (
          <li key={w.lemma}>
            <span className="my-words__lt" lang="lt">{w.lemma}</span>
            <span className="my-words__tr">{w[lang]}</span>
            <span className={`badge badge--${stage(w)}`}>{labels[`stage_${stage(w)}`]}</span>
            <button type="button" className="btn btn--soft btn--icon" aria-label={`${labels.remove}: ${w.lemma}`} onClick={() => removeWord(w.lemma)}><Icon name="x" /></button>
          </li>
        ))}
      </ul>
    </>
  );
}
