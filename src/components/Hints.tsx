import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';
import Scheme from './Scheme';
import type { Scheme as S } from '../lib/scheme';

type Lang = 'ru' | 'en';
interface Props {
  taskId: string;
  lang: Lang;
  scheme?: S;
  steps: string[];
  answer: string;
  labels: { scheme: string; firstStep: string; solution: string; answer: string };
}

// Hints one at a time: the scheme with "?", the first step, then the whole solution with the scheme filled in.
// A wrong answer (TaskCheck sends "tiltas:check") opens the scheme by itself.
// The button is in TaskCheck, next to "Check": it asks for a hint with "tiltas:hint-open", and this part says with
// "tiltas:hint-left" which one comes next.
export default function Hints({ taskId, lang, scheme, steps, answer, labels }: Props) {
  const kinds = [scheme && 'scheme', steps.length > 1 && 'first', 'solution'].filter(Boolean) as string[];
  const [level, setLevel] = useState(0);
  const has = (k: string) => kinds.indexOf(k) > -1 && kinds.indexOf(k) < level;
  const done = has('solution');

  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<{ taskId: string; ok: boolean }>).detail;
      if (d.taskId === taskId && !d.ok && scheme) setLevel((l) => Math.max(l, 1));
    };
    window.addEventListener('tiltas:check', on);
    return () => window.removeEventListener('tiltas:check', on);
  }, [taskId, scheme]);

  const total = kinds.length;
  const next = level >= total ? null : kinds[level] === 'solution' ? 'solution' : 'hint';
  const box = useRef<HTMLDivElement>(null);
  const asked = useRef(false);
  useEffect(() => {
    const say = () => window.dispatchEvent(new CustomEvent('tiltas:hint-left', { detail: { taskId, next, n: level + 1, total } }));
    const open = (e: Event) => {
      if ((e as CustomEvent<{ taskId: string }>).detail.taskId !== taskId || !next) return;
      asked.current = true;
      setLevel(level + 1);
      // TaskCheck counts a right answer after a hint as "solved with help".
      window.dispatchEvent(new CustomEvent('tiltas:hint', { detail: { taskId } }));
    };
    say();
    window.addEventListener('tiltas:hint-ask', say);
    window.addEventListener('tiltas:hint-open', open);
    return () => { window.removeEventListener('tiltas:hint-ask', say); window.removeEventListener('tiltas:hint-open', open); };
  }, [taskId, level, next, total]);
  // The hint just asked for opens under the answer: bring it into sight.
  useEffect(() => {
    if (!asked.current) return;
    asked.current = false;
    box.current?.lastElementChild?.scrollIntoView({ block: 'nearest' });
  }, [level]);

  return (
    <div className="hints" ref={box}>
      {has('scheme') && !done && (
        <section className="hint-card" aria-live="polite">
          <h3 className="callout__title"><Icon name="bulb" /> <span lang="lt">Schema</span> <span className="native">({labels.scheme})</span></h3>
          <Scheme scheme={scheme!} lang={lang} />
        </section>
      )}
      {has('first') && !done && (
        <section className="hint-card" aria-live="polite">
          <h3 className="callout__title"><Icon name="bulb" /> {labels.firstStep}</h3>
          <p>{steps[0]}</p>
        </section>
      )}
      {done && (
        <section className="hint-card hint-card--solution" aria-live="polite">
          <h2>{labels.solution}</h2>
          {scheme && <Scheme scheme={scheme} lang={lang} solved />}
          <ol className="steps">{steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
          <p className="answer">{labels.answer}: {answer}</p>
        </section>
      )}
    </div>
  );
}
