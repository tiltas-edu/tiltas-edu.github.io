import { useEffect, useState } from 'react';
import Icon from './Icon';
import type { IconName } from './icons';
import { loadAll } from '../lib/progress';
import { dueWords, loadWords } from '../lib/mywords';
import { loadAsked } from '../lib/asked';
import { loadPlan, planFor, savePlan, stepDone, type Step, type TodayTask } from '../lib/today';

export interface TodayItem extends TodayTask { href: string; lt: string; groupTitle: string }

interface Props {
  tasks: TodayItem[];
  askedIds: string[];
  hrefs: { myWords: string; asked: string };
  labels: {
    title: string; done: string; ticked: string;
    words: string; wordsSub: string; firstWords: string; firstWordsSub: string;
    again: string; fix: string; asked: string; askedSub: string; next: string;
  };
}

// "Today" on the home page: up to 3 steps from this browser's progress (src/lib/today.ts), made once a day;
// a step done stays in the list with a tick.
export default function Today({ tasks, askedIds, hrefs, labels }: Props) {
  const [plan, setPlan] = useState<{ step: Step; ok: boolean }[] | null>(null);

  useEffect(() => {
    const build = () => {
      const now = Date.now();
      const words = Object.values(loadWords());
      const input = { tasks, askedIds, now, words, logs: loadAll(tasks.map((t) => t.id)), askedDone: loadAsked() };
      const p = planFor(loadPlan(), input);
      savePlan(p);
      const due = dueWords(words, now).length;
      setPlan(p.steps.map((s) => ({
        ok: stepDone(s, p, input),
        // The number of words as it is now; the first words, once added, wait to be learned.
        step: due && (s.kind === 'words' || s.kind === 'first-words') ? { kind: 'words', n: due } : s,
      })));
    };
    build();
    // Back from a task with the browser's back button (page restored from memory): the plan may have changed.
    const shown = (e: PageTransitionEvent) => { if (e.persisted) build(); };
    window.addEventListener('pageshow', shown);
    window.addEventListener('storage', build);
    return () => { window.removeEventListener('pageshow', shown); window.removeEventListener('storage', build); };
  }, []);

  if (!plan) return null;
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const row = (key: string, icon: IconName, href: string, title: string, sub: string, ok: boolean, lt?: boolean) => (
    <li key={key}>
      <a className={`card today__step${ok ? ' today__step--done' : ''}`} href={href}>
        <span className="today__icon"><Icon name={ok ? 'check' : icon} /></span>
        <span>
          <strong>{title}</strong>
          {/* Done is said by the icon and a word, not by the colour alone. */}
          {ok ? <span className="today__sub">{labels.ticked}</span> : <span className="today__sub" lang={lt ? 'lt' : undefined}>{sub}</span>}
        </span>
      </a>
    </li>
  );
  const task = (id: string) => byId.get(id)!;

  return (
    <section className="today" aria-labelledby="today-title">
      <h2 id="today-title">{labels.title}</h2>
      {plan.every((x) => x.ok) && <p className="callout callout--ok"><Icon name="check" /> {labels.done}</p>}
      {plan.length > 0 && (
        <ol className="today__list">
          {plan.map(({ step: s, ok }) => {
            if (s.kind === 'words') return row('w', 'book', hrefs.myWords, labels.words, ok ? '' : labels.wordsSub.replace('{n}', String(s.n)), ok);
            if (s.kind === 'first-words') return row('fw', 'book', hrefs.myWords, labels.firstWords, labels.firstWordsSub, ok);
            if (s.kind === 'fix') return row('f', 'bulb', task(s.id).href, `${s.again ? labels.again : labels.fix}: ${task(s.id).groupTitle}`, task(s.id).lt, ok, true);
            if (s.kind === 'asked') return row('a', 'tasks', hrefs.asked, labels.asked, labels.askedSub, ok);
            return row('n', 'star', task(s.id).href, `${labels.next}: ${task(s.id).groupTitle}`, task(s.id).lt, ok, true);
          })}
        </ol>
      )}
    </section>
  );
}
