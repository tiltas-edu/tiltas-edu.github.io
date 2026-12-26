import { useMemo, useState } from 'react';
import Icon from './Icon';
import { whatChoices } from '../lib/asked';

interface Props {
  taskId: string;
  what: string;
  traps: { text: string; hint: string }[];
  labels: { ask: string; found: string; skip: string; options: string };
}

/** Opens the answer part of the page (the flow block in tasks/[id].astro) and moves there. */
function toAnswer() {
  document.querySelector<HTMLElement>('[data-flow]')?.setAttribute('data-flow', 'answer');
  document.getElementById('answer-h')?.focus({ preventScroll: true });
  // The whole form, so the field is not left behind the buttons at the bottom of a phone.
  document.querySelector('.flow__answer form')?.scrollIntoView({ block: 'nearest' });
}

// First step of a task: what does the question ask for? Nothing is stored and nothing counts as a mistake here:
// it is reading, not solving. The same choices as in the "What is asked?" trainer.
export default function Understand({ taskId, what, traps, labels }: Props) {
  const choices = useMemo(() => whatChoices(what, traps, taskId), [what, traps, taskId]);
  const [tried, setTried] = useState<string[]>([]);
  const [hint, setHint] = useState('');
  const [done, setDone] = useState(false);

  if (done) return <p className="callout callout--ok understand__done"><Icon name="check" /> <span>{labels.found} <strong>{what}</strong></span></p>;
  return (
    <>
      <h2>{labels.ask}</h2>
      <div className="choices" role="group" aria-label={labels.options}>
        {choices.map((c) => (
          <button key={c.text} type="button" className={`choice${tried.includes(c.text) ? ' choice--off' : ''}`} disabled={tried.includes(c.text)}
            onClick={() => {
              if (c.hint === null) { setDone(true); toAnswer(); return; }
              setTried((t) => [...t, c.text]);
              setHint(c.hint);
            }}>{c.text}</button>
        ))}
      </div>
      <div aria-live="polite">{hint && <p className="callout callout--hint" ref={(el) => el?.scrollIntoView({ block: 'nearest' })}><Icon name="bulb" /> {hint}</p>}</div>
      <button type="button" className="link-btn" onClick={toAnswer}>{labels.skip}</button>
    </>
  );
}
