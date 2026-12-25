import { useEffect, useState } from 'react';
import Icon from './Icon';
import SpeakButton from './SpeakButton';
import { markDay } from '../lib/achievements';
import { addWord, answer, dueWords, isKnown, loadWords, putWord, removeWord, stage, type MyWord } from '../lib/mywords';
import { loadCatalog, type Catalog } from '../lib/catalog';

interface Props {
  base: string;
  lang: 'ru' | 'en';
  tasksHref: string;
  labels: {
    empty: string; openTasks: string; total: string; due: string; known: string;
    start: string; flip: string; know: string; notYet: string; card: string; doneToday: string; nextTime: string;
    list: string; remove: string; removed: string; undo: string; addTop: string; addTopLead: string; knowTop: string; stage_new: string; stage_learning: string; stage_known: string; listen: string;
  };
}

// Review of the words tapped in task texts: due cards one by one, then the whole list.
export default function MyWords({ base, lang, tasksHref, labels }: Props) {
  const [all, setAll] = useState<MyWord[] | null>(null);
  const [queue, setQueue] = useState<MyWord[] | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [tick, setTick] = useState(0);
  const [top, setTop] = useState<Catalog['top']>([]);
  // The last removed card, kept whole so "Undo" brings back its box and dates too.
  const [gone, setGone] = useState<MyWord | null>(null);
  useEffect(() => { loadCatalog(base).then((c) => c && setTop(c.top)); }, [base]);

  useEffect(() => {
    const sync = () => setAll(Object.values(loadWords()).sort((a, b) => b.added - a.added));
    sync();
    window.addEventListener('tiltas:words', sync);
    window.addEventListener('storage', sync);
    return () => { window.removeEventListener('tiltas:words', sync); window.removeEventListener('storage', sync); };
  }, []);

  if (!all) return null;
  // The next most frequent task words that are not in the list yet.
  const have = new Set(all.map((w) => w.lemma.toLowerCase()));
  const nextTop = top.filter((w) => !have.has(w.lemma.toLowerCase())).slice(0, 10);
  const addTop = nextTop.length > 0 && (
    <div className="row">
      <button type="button" className="btn btn--soft" onClick={() => nextTop.forEach(addWord)}><Icon name="star" /> {labels.addTop}</button>
      <span className="note">{labels.addTopLead}</span>
    </div>
  );
  // Stays after the last word is removed too, so the list can come back.
  const undo = (
    <div aria-live="polite">
      {gone && (
        <p className="row">
          <span>{labels.removed.replace('{w}', gone.lemma)}</span>
          <button type="button" className="btn btn--soft" onClick={() => { putWord(gone); setGone(null); }}><Icon name="flip" /> {labels.undo}</button>
        </p>
      )}
    </div>
  );
  if (all.length === 0) {
    return (
      <div className="callout callout--hint">
        <p><Icon name="bulb" /> {labels.empty}</p>
        <a className="btn" href={tasksHref}><Icon name="tasks" /> {labels.openTasks}</a>
        {addTop}
        {undo}
      </div>
    );
  }
  const knownSet = new Set(all.filter(isKnown).map((w) => w.lemma.toLowerCase()));
  const knownTop = top.filter((w) => knownSet.has(w.lemma.toLowerCase())).length;

  const now = Date.now();
  const due = dueWords(all, now);
  const known = all.filter(isKnown).length;

  const next = (ok: boolean) => {
    const w = queue![0];
    putWord(answer(w, ok, Date.now()));
    markDay();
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
        <div className="note">{labels.card}: {queue.length}</div>
        {/* A tap on the card is a shortcut for the "Flip" button below; a screen reader hears each side as it appears. */}
        <div aria-live="polite">
          <div key={tick} className="flash pop" onClick={flip}>
            {flipped ? <div><strong>{w[lang]}</strong><small lang="lt">{w.lemma}</small></div> : <div lang="lt">{w.lemma}</div>}
          </div>
        </div>
        <div className="row">
          <SpeakButton word={w.lemma} label={labels.listen} />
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
      {top.length > 0 && <p className="note">{labels.knowTop.replace('{n}', String(knownTop)).replace('{total}', String(top.length))}</p>}

      {session ?? (due.length > 0
        ? <button className="btn" onClick={() => setQueue(due)}><Icon name="flip" /> {labels.start}</button>
        : <p className="callout callout--ok"><Icon name="check" /> {labels.nextTime}</p>)}

      {addTop}

      <h2>{labels.list}</h2>
      <ul className="my-words">
        {all.map((w) => (
          <li key={w.lemma}>
            <SpeakButton word={w.lemma} label={labels.listen} />
            <span className="my-words__lt" lang="lt">{w.lemma}</span>
            <span className="my-words__tr">{w[lang]}</span>
            <span className={`badge badge--${stage(w)}`}>{labels[`stage_${stage(w)}`]}</span>
            <button type="button" className="btn btn--soft btn--icon" aria-label={`${labels.remove}: ${w.lemma}`} onClick={() => { setGone(w); removeWord(w.lemma); }}><Icon name="x" /></button>
          </li>
        ))}
      </ul>
      {undo}
    </>
  );
}
