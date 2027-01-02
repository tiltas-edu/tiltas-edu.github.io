import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';
import SpeakButton from './SpeakButton';
import { isCorrect, hintFor } from '../lib/answer';
import { load, record, save, type State } from '../lib/progress';
import { markDay } from '../lib/achievements';
import { hintForLinks, linkText, rightSide, wrongOnes, type Links, type Pair } from '../lib/pairs';

interface Props {
  /** id of the page heading that names the answer (no second hidden legend then). */
  labelledBy?: string;
  /** Remembered in this browser once solved, so the subject page can mark it. */
  taskId: string;
  /** Page language, for the option notes. */
  lang?: string;
  accepted: string[];
  /** Typical wrong answers with a hint in the page language. */
  mistakes?: { value: string; hint: string }[];
  labels: { yourAnswer: string; check: string; correct: string; wrong: string; tryAgain: string; recheckNote: string; fixed: string; pairsHint: string; options: string; pairRight: string; pairWrong: string; hint: string; hintOf: string; solution: string; listen: string };
  unit?: string;
  /** Answer options (Lithuanian). Without them the child types a number. */
  choices?: string[];
  /** Option → its recording (`optionAudio`); an option without one has no button. */
  say?: Record<string, string>;
  /** What a short or coded option means, in the page language ("dgs. I asm." → "plural, 1st person: we"). */
  notes?: Record<string, string>;
  /** Where to go after a right answer: the next task, or the list when this was the last one. */
  next?: { href: string; label: string };
  /** A "Sujunk" task: link each left item to an option on the right. */
  pairs?: Pair[];
}

export default function TaskCheck({ taskId, lang, accepted, mistakes = [], labels, unit, choices, notes = {}, say = {}, pairs, labelledBy, next: onward }: Props) {
  const [value, setValue] = useState('');
  // Match tasks: the links so far, the left item waiting for its option, the rows that were wrong.
  const [links, setLinks] = useState<Links>({});
  const [sel, setSel] = useState<number | null>(0);
  const [bad, setBad] = useState<number[]>([]);
  const right = pairs ? rightSide(pairs, taskId) : [];
  const full = !!pairs && pairs.every((_, i) => links[i] !== undefined);
  const [state, setState] = useState<'idle' | 'ok' | 'bad'>('idle');
  const [hint, setHint] = useState<string | null>(null);
  const [after, setAfter] = useState<{ state: State; fixed: boolean } | null>(null);
  // A hint opened or a wrong answer on this visit: the task then has to be solved again on another day.
  const helped = useRef(false);
  // The last wrong answer of this visit: checking the same one again is not a new mistake.
  const lastWrong = useRef<string | null>(null);
  // The translation of the task was opened on this visit: no "read it yourself" mark then.
  const translated = useRef(false);

  // Which hint comes next (Hints says so); null when there is none left.
  const [left, setLeft] = useState<{ next: 'hint' | 'solution' | null; n: number; total: number } | null>(null);
  const result = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<{ taskId: string; next: 'hint' | 'solution' | null; n: number; total: number }>).detail;
      if (d.taskId === taskId) setLeft(d);
    };
    window.addEventListener('tiltas:hint-left', on);
    window.dispatchEvent(new Event('tiltas:hint-ask'));
    return () => window.removeEventListener('tiltas:hint-left', on);
  }, [taskId]);
  // On a phone the result may open behind the buttons at the bottom.
  useEffect(() => { if (state !== 'idle') result.current?.scrollIntoView({ block: 'nearest' }); }, [state, hint]);

  useEffect(() => {
    const on = (e: Event) => { if ((e as CustomEvent<{ taskId: string }>).detail.taskId === taskId) helped.current = true; };
    const onTr = () => { translated.current = true; };
    window.addEventListener('tiltas:hint', on);
    window.addEventListener('tiltas:translation', onTr);
    return () => { window.removeEventListener('tiltas:hint', on); window.removeEventListener('tiltas:translation', onTr); };
  }, [taskId]);

  const submit = (e: React.SyntheticEvent) => {
    e.preventDefault();
    const given = pairs ? linkText(pairs, links) : value;
    const wrong = pairs ? wrongOnes(pairs, links) : [];
    const ok = pairs ? wrong.length === 0 : isCorrect(accepted, value);
    setBad(wrong);
    setState(ok ? 'ok' : 'bad');
    setHint(ok ? null : pairs ? hintForLinks(mistakes, pairs, links) : hintFor(mistakes, value));
    if (!ok && lastWrong.current === given) return;
    lastWrong.current = ok ? null : given;
    // Remembered in this browser: the subject page marks the task, "My mistakes" lists it until it is solved without help.
    const prev = load(taskId);
    const next = record(prev, { ok, value: given, helped: helped.current, translated: translated.current, now: Date.now() });
    save(taskId, next);
    markDay();
    if (!ok) helped.current = true;
    setAfter(ok ? { state: next.state, fixed: next.state === 'solved' && prev !== null && prev.state !== 'solved' } : null);
    // Hints opens the solution scheme after a wrong answer.
    window.dispatchEvent(new CustomEvent('tiltas:check', { detail: { taskId, ok } }));
  };

  const pick = (to: string) => {
    if (sel === null || !pairs) return;
    const next = { ...links, [sel]: to };
    setLinks(next);
    setState('idle');
    setBad((b) => b.filter((i) => i !== sel));
    // On to the next item without an option, so linking them in order takes one tap each.
    const order = pairs.map((_, k) => (sel + 1 + k) % pairs.length);
    setSel(order.find((k) => next[k] === undefined) ?? null);
  };

  // Next to the option, not in it: listening is not choosing.
  const speak = (o: string) => say[o] && <SpeakButton word={o} id={say[o]} label={labels.listen} />;

  const note = (o: string) => notes[o] && <span className="choice__note native" lang={lang}>{notes[o]}</span>;

  return (
    <form onSubmit={submit}>
      {pairs && (
        <div className="pairs">
          <p className="note pairs__hint">{labels.pairsHint}</p>
          <ol className="pairs__left">
            {pairs.map((p, i) => (
              <li key={i} className="voiced">
                <button type="button" className={`pair${bad.includes(i) ? ' pair--bad' : ''}${state === 'ok' ? ' pair--ok' : ''}`}
                  aria-pressed={sel === i} onClick={() => setSel(i)}>
                  <span lang="lt">{p.lt}{note(p.lt)}</span>
                  <span className="pair__to" lang="lt">
                    {/* Right or wrong is said by an icon and words too, not by the colour alone. */}
                    {bad.includes(i) && <><Icon name="x" /><span className="sr-only">{labels.pairWrong}: </span></>}
                    {state === 'ok' && <><Icon name="check" /><span className="sr-only">{labels.pairRight}: </span></>}
                    {links[i] ?? '?'}
                  </span>
                </button>
                {speak(p.lt)}
              </li>
            ))}
          </ol>
          <div className="pairs__right" role="group" aria-label={labels.options}>
            {right.map((r) => (
              <span key={r} className="voiced"><button type="button" className="choice pair-opt" lang="lt" disabled={sel === null} onClick={() => pick(r)}><span>{r}{note(r)}</span></button>{speak(r)}</span>
            ))}
          </div>
        </div>
      )}
      {choices ? (
        <fieldset className="choices" aria-labelledby={labelledBy}>
          {/* The page heading names the group when there is one; a hidden legend only otherwise. */}
          {!labelledBy && <legend className="sr-only">{labels.yourAnswer}</legend>}
          {choices.map((c) => (
            <div key={c} className="voiced"><label className="choice" lang="lt">
              <input type="radio" name="answer" value={c} checked={value === c}
                onChange={() => { setValue(c); setState('idle'); }} />
              <span>{c}{note(c)}</span>
            </label>{speak(c)}</div>
          ))}
        </fieldset>
      ) : null}
      <div className="row">
        {!choices && !pairs && <label>
          <span className="sr-only">{labels.yourAnswer}</span>
          <input
            type="text"
            inputMode="decimal"
            placeholder={labels.yourAnswer}
            value={value}
            onChange={(e) => { setValue(e.target.value); setState('idle'); }}
          />
        </label>}
        {unit && <strong>{unit}</strong>}
      </div>
      <div aria-live="polite" ref={result} className="task-result">
        {state === 'ok' && (
          <p className="callout callout--ok pop">
            <Icon name="check" /> <strong>{labels.correct}</strong>
            {after?.fixed && <> {labels.fixed}</>}
            {after?.state === 'recheck' && <> {labels.recheckNote}</>}
          </p>
        )}
        {state === 'bad' && hint && (
          <p className="callout callout--hint"><Icon name="bulb" /> {hint} {labels.tryAgain}</p>
        )}
        {state === 'bad' && !hint && <p className="callout callout--bad"><Icon name="x" /> {labels.wrong}</p>}
      </div>
      {/* On phones this row is fixed at the bottom, under the thumb. */}
      <div className="task-actions">
        {left?.next && (
          <button type="button" className="btn btn--soft" aria-label={`${left.next === 'solution' ? labels.solution : labels.hint} (${labels.hintOf.replace('{n}', String(left.n)).replace('{total}', String(left.total))})`}
            onClick={() => window.dispatchEvent(new CustomEvent('tiltas:hint-open', { detail: { taskId } }))}>
            <Icon name="bulb" /> {left.next === 'solution' ? labels.solution : labels.hint}
          </button>
        )}
        {state === 'ok' && onward
          ? <a className="btn" href={onward.href}>{onward.label}</a>
          : <button className="btn" type="submit" disabled={pairs ? !full : !value}><Icon name="check" /> {labels.check}</button>}
      </div>
    </form>
  );
}
