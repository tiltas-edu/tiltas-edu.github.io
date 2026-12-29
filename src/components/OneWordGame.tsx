import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';
import SpeakButton from './SpeakButton';
import TapText from './TapText';
import type { Entry, Token } from '../lib/lookup';
import { ROUND, pieces, shuffled, wordRound } from '../lib/oneword';
import { markDay } from '../lib/achievements';

/** One of the two texts of a pair. */
export interface WordText { /** Recording of the whole text. */ say: string; word: string; gloss: string; means: string; translation: string; tokens: Token[]; entries: Entry[] }
export interface OneWordItem { id: string; lt: string; trap: string; texts: [WordText, WordText] }

interface Props {
  items: OneWordItem[];
  lang: 'ru' | 'en';
  total: number;
  myWordsHref: string;
  tapLabels: { tapHint: string; inTasks: string; add: string; added: string; remove: string; open: string; close: string; listen: string; listenTask: string; stop: string };
  labels: {
    of: string; first: string; second: string; find: string; same: string; means: string; found: string; other: string; look: string;
    correct: string; both: string; next: string; done: string; doneLead: string; again: string; options: string; listen: string;
  };
}

type Step = 'find' | 'means' | 'done';

// "One word changes it all": find the word that is not the same in two tasks, then say what the task means with it.
export default function OneWordGame({ items, lang, total, myWordsHref, tapLabels, labels }: Props) {
  const [round, setRound] = useState<{ item: OneWordItem; n: 0 | 1 }[]>([]);
  const [choices, setChoices] = useState<string[]>([]);
  const [at, setAt] = useState(0);
  const [step, setStep] = useState<Step>('find');
  const [tried, setTried] = useState<string[]>([]);
  const [hint, setHint] = useState('');
  const top = useRef<HTMLParagraphElement>(null);
  const head = useRef<HTMLHeadingElement>(null);
  const pane = useRef<HTMLDivElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

  const options = (r: { item: OneWordItem; n: 0 | 1 } | undefined) => (r ? shuffled([...r.item.texts.map((x) => x.means), r.item.trap]) : []);
  const show = (r: { item: OneWordItem; n: 0 | 1 }[], i: number) => { setRound(r); setAt(i); setStep('find'); setTried([]); setHint(''); setChoices(options(r[i])); };
  const start = () => show(wordRound(items, round.map((x) => x.item.id)), 0);
  useEffect(start, []); // eslint-disable-line react-hooks/exhaustive-deps
  // The button just tapped is gone: go to the new step, or to the top of the next pair.
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    if (step === 'find') {
      top.current?.focus({ preventScroll: true });
      top.current?.scrollIntoView();
      return;
    }
    head.current?.focus({ preventScroll: true });
    pane.current?.scrollIntoView({ block: 'nearest' });
  }, [step, at, round]);

  // The hint opens under the texts, on a phone that may be below the screen.
  useEffect(() => { if (hint) tip.current?.scrollIntoView({ block: 'nearest' }); }, [hint, tried]);

  if (!round.length) return null;
  const go = (s: Step) => { moved.current = true; setTried([]); setHint(''); setStep(s); };

  if (at >= round.length) {
    return (
      <div className="goal pop">
        <h2>{labels.done.replace('{n}', String(round.length))}</h2>
        <p className="note">{labels.doneLead}</p>
        <button type="button" className="btn" onClick={() => { moved.current = true; start(); }}><Icon name="flip" /> {labels.again}</button>
      </div>
    );
  }

  const { item, n } = round[at];
  const other = n ? 0 : 1;
  const asked = item.texts[n];
  const fill = (s: string, t: WordText) => s.replace('{w}', t.word).replace('{x}', t.gloss);
  const plain = (k: 0 | 1, mark: boolean) => pieces(item.lt, k).map((p, i) => (p.diff && mark ? <mark key={i}>{p.t}</mark> : p.t));

  const pick = (c: string) => {
    if (c === asked.means) {
      go('done');
      // The last pair: the round counts as practice for the day.
      if (at === round.length - 1) { markDay(); window.dispatchEvent(new Event('tiltas:asked')); }
      return;
    }
    setTried([...tried, c]);
    setHint(c === item.texts[other].means ? fill(labels.other, item.texts[other]) : fill(labels.look, asked));
  };

  return (
    <div className="game oneword">
      <p className="note" ref={top} tabIndex={-1}>{labels.of.replace('{n}', String(at + 1)).replace('{total}', String(ROUND))}</p>

      {step === 'find' && (
        <>
          <h2>{labels.find}</h2>
          <p className="note">{labels.first}</p>
          <p className="task-lt" lang="lt">{plain(other, false)}</p>
          <p className="note">{labels.second}</p>
          <p className="task-lt" lang="lt">
            {pieces(item.lt, n).map((p, i) => (p.word
              ? <button key={i} type="button" className="tap-word" onClick={() => (p.diff ? go('means') : setHint(labels.same.replace('{w}', p.t)))}>{p.t}</button>
              : p.t))}
          </p>
        </>
      )}

      {step === 'means' && <TapText key={item.id} tokens={asked.tokens} entries={asked.entries} say={asked.say} lang={lang} total={total} myWordsHref={myWordsHref} labels={tapLabels} />}

      <div className="oneword__pane" ref={pane}>
        {step === 'means' && (
          <>
            <p className="callout callout--ok"><Icon name="check" /> <span>{labels.found} <strong lang="lt">{item.texts[other].word}</strong> → <strong lang="lt">{asked.word}</strong></span></p>
            <h2 ref={head} tabIndex={-1}>{fill(labels.means, asked)}</h2>
            <div className="choices" role="group" aria-label={labels.options}>
              {choices.map((c) => (
                <button key={c} type="button" className={`choice${tried.includes(c) ? ' choice--off' : ''}`} disabled={tried.includes(c)} onClick={() => pick(c)}>{c}</button>
              ))}
            </div>
          </>
        )}
        <div ref={tip} className="oneword__tip" aria-live="polite">{hint && <p className="callout callout--hint"><Icon name="bulb" /> {hint}</p>}</div>
        {step === 'done' && (
          <div className="pop">
            <h2 ref={head} tabIndex={-1}><Icon name="check" /> {labels.correct} {labels.both}</h2>
            <ul className="oneword__both">
              {([other, n] as const).map((k) => {
                const x = item.texts[k];
                return (
                  <li key={k}>
                    <p className="said"><SpeakButton word={item.texts[k].word} id={x.say} label={tapLabels.listenTask} /> <span lang="lt" className="oneword__lt">{plain(k, true)}</span></p>
                    <p className="note">{x.translation}</p>
                    <p className="said"><SpeakButton word={x.word} label={labels.listen} /> <span><strong lang="lt">{x.word}</strong> — {x.gloss}</span></p>
                    <p><strong>{x.means}</strong></p>
                  </li>
                );
              })}
            </ul>
            <button type="button" className="btn" onClick={() => { moved.current = true; show(round, at + 1); }}>{labels.next}</button>
          </div>
        )}
      </div>
    </div>
  );
}
