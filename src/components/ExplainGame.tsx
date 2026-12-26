import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';
import TapText from './TapText';
import type { Entry, Token } from '../lib/lookup';
import { explainRound } from '../lib/explain';
import { markDay } from '../lib/achievements';

export interface ExplainItem {
  id: string;
  group: string;
  level: number;
  href: string;
  tokens: Token[];
  entries: Entry[];
  say?: string;
  translation: string;
  what: string;
  /** Wrong readings of the question that a word of the task disproves. */
  traps: { text: string; hint: string }[];
}

interface Props {
  items: ExplainItem[];
  lang: 'ru' | 'en';
  total: number;
  myWordsHref: string;
  tapLabels: { tapHint: string; inTasks: string; add: string; added: string; remove: string; open: string; close: string; listen: string; listenTask: string; stop: string };
  labels: {
    of: string; tell: string; known: string; find: string; noCount: string; ready: string; compare: string; what: string; same: string; yes: string;
    notQuite: string; retell: string; nowSame: string; trick: string; reads: string; says: string; why: string; show: string; proof: string;
    next: string; solve: string; done: string; doneLead: string; again: string;
  };
}
type Step = 'tell' | 'compare' | 'retell' | 'trick' | 'proof';

// "Explain it to me": the child tells an adult what a task is about, they compare, then the adult "makes a mistake"
// and the child proves it wrong with a word from the task. The site cannot hear them, so nothing is marked as wrong.
export default function ExplainGame({ items, lang, total, myWordsHref, tapLabels, labels }: Props) {
  const [round, setRound] = useState<ExplainItem[]>([]);
  // Which mistake the adult makes in each task of the round.
  const [picks, setPicks] = useState<number[]>([]);
  const [at, setAt] = useState(0);
  const [step, setStep] = useState<Step>('tell');
  const top = useRef<HTMLParagraphElement>(null);
  const head = useRef<HTMLHeadingElement>(null);
  const pane = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

  const start = () => {
    const r = explainRound(items, round.map((x) => x.id));
    setRound(r);
    setPicks(r.map((x) => Math.floor(Math.random() * x.traps.length)));
    setAt(0); setStep('tell');
  };
  useEffect(start, []); // eslint-disable-line react-hooks/exhaustive-deps
  // The button just tapped is gone: go to the new step, or to the text of the next task.
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    if (step === 'tell') {
      top.current?.focus({ preventScroll: true });
      top.current?.scrollIntoView();
      return;
    }
    head.current?.focus({ preventScroll: true });
    // The new buttons may be below the screen; scroll only as far as needed, so the task stays in sight.
    pane.current?.scrollIntoView({ block: 'nearest' });
  }, [step, at, round]);

  if (!round.length) return null;
  const go = (s: Step) => { moved.current = true; setStep(s); };

  if (at >= round.length) {
    return (
      <div className="goal pop">
        <h2>{labels.done.replace('{n}', String(round.length))}</h2>
        <p className="note">{labels.doneLead}</p>
        <button type="button" className="btn" onClick={() => { moved.current = true; start(); }}><Icon name="flip" /> {labels.again}</button>
      </div>
    );
  }

  const item = round[at];
  const trap = item.traps[picks[at]];
  const prove = () => {
    go('proof');
    markDay();
    window.dispatchEvent(new Event('tiltas:asked'));
  };
  const title = (icon: 'family' | 'check' | 'bulb', text: string) => <h2 ref={head} tabIndex={-1}><Icon name={icon} /> {text}</h2>;
  const what = <p className="callout callout--ok"><Icon name="check" /> {labels.what} <strong>{item.what}</strong></p>;

  return (
    <div className="game explain">
      <p className="note" ref={top} tabIndex={-1}>{labels.of.replace('{n}', String(at + 1)).replace('{total}', String(round.length))}</p>
      <TapText key={item.id} tokens={item.tokens} entries={item.entries} say={item.say} lang={lang} total={total} myWordsHref={myWordsHref} labels={tapLabels} />

      <div className="explain__pane" ref={pane}>
        {step === 'tell' && (
          <>
            {title('family', labels.tell)}
            <ul className="explain__ask"><li>{labels.known}</li><li>{labels.find}</li></ul>
            <p className="note">{labels.noCount}</p>
            <button type="button" className="btn" onClick={() => go('compare')}>{labels.ready}</button>
          </>
        )}
        {step === 'compare' && (
          <>
            {title('check', labels.compare)}
            {what}
            <p className="task-tr">{item.translation}</p>
            <p><strong>{labels.same}</strong></p>
            <div className="row">
              <button type="button" className="btn" onClick={() => go('trick')}>{labels.yes}</button>
              <button type="button" className="btn btn--soft" onClick={() => go('retell')}>{labels.notQuite}</button>
            </div>
          </>
        )}
        {step === 'retell' && (
          <>
            {title('bulb', labels.compare)}
            {what}
            <p className="callout callout--hint">{labels.retell}</p>
            <button type="button" className="btn" onClick={() => go('trick')}>{labels.nowSame}</button>
          </>
        )}
        {(step === 'trick' || step === 'proof') && (
          <>
            {title('family', labels.trick)}
            <p className="note">{labels.reads}</p>
            <blockquote className="explain__says">{labels.says.replace('{x}', trap.text)}</blockquote>
            {step === 'trick' ? (
              <>
                <p><strong>{labels.why}</strong></p>
                <button type="button" className="btn" onClick={prove}>{labels.show}</button>
              </>
            ) : (
              <div className="pop">
                <p className="callout callout--ok"><Icon name="check" /> {labels.proof} {trap.hint}</p>
                <div className="row">
                  <button type="button" className="btn" onClick={() => { moved.current = true; setAt(at + 1); setStep('tell'); }}>{labels.next}</button>
                  <a className="btn btn--soft" href={item.href}>{labels.solve}</a>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
