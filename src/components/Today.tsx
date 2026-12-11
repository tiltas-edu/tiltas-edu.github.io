import { useEffect, useState } from 'react';
import Icon from './Icon';
import type { IconName } from './icons';
import { loadAll } from '../lib/progress';
import { loadWords } from '../lib/mywords';
import { loadAsked } from '../lib/asked';
import { todayPlan, type Step, type TodayTask } from '../lib/today';

export interface TodayItem extends TodayTask { href: string; lt: string; groupTitle: string }

interface Props {
  tasks: TodayItem[];
  askedIds: string[];
  hrefs: { myWords: string; asked: string };
  labels: {
    title: string; done: string;
    words: string; wordsSub: string; firstWords: string; firstWordsSub: string;
    again: string; fix: string; asked: string; askedSub: string; next: string;
  };
}

// "Today" on the home page: up to 3 steps from this browser's progress (src/lib/today.ts). Nothing is stored here.
export default function Today({ tasks, askedIds, hrefs, labels }: Props) {
  const [plan, setPlan] = useState<Step[] | null>(null);

  useEffect(() => {
    const build = () => setPlan(todayPlan({
      tasks, askedIds, now: Date.now(),
      logs: loadAll(tasks.map((t) => t.id)),
      words: Object.values(loadWords()),
      askedDone: loadAsked(),
    }));
    build();
    // Back from a task with the browser's back button (page restored from memory): the plan may have changed.
    const shown = (e: PageTransitionEvent) => { if (e.persisted) build(); };
    window.addEventListener('pageshow', shown);
    window.addEventListener('storage', build);
    return () => { window.removeEventListener('pageshow', shown); window.removeEventListener('storage', build); };
  }, []);

  if (!plan) return null;
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const row = (key: string, icon: IconName, href: string, title: string, sub: string, lt?: boolean) => (
    <li key={key}>
      <a className="card today__step" href={href}>
        <span className="today__icon"><Icon name={icon} /></span>
        <span>
          <strong>{title}</strong>
          <span className="today__sub" lang={lt ? 'lt' : undefined}>{sub}</span>
        </span>
      </a>
    </li>
  );
  const task = (id: string) => byId.get(id)!;

  return (
    <section className="today" aria-labelledby="today-title">
      <h2 id="today-title">{labels.title}</h2>
      {plan.length === 0 ? <p className="callout callout--ok"><Icon name="check" /> {labels.done}</p> : (
        <ol className="today__list">
          {plan.map((s) => {
            if (s.kind === 'words') return row('w', 'book', hrefs.myWords, labels.words, labels.wordsSub.replace('{n}', String(s.n)));
            if (s.kind === 'first-words') return row('fw', 'book', hrefs.myWords, labels.firstWords, labels.firstWordsSub);
            if (s.kind === 'fix') return row('f', 'bulb', task(s.id).href, `${s.again ? labels.again : labels.fix}: ${task(s.id).groupTitle}`, task(s.id).lt, true);
            if (s.kind === 'asked') return row('a', 'tasks', hrefs.asked, labels.asked, labels.askedSub);
            return row('n', 'star', task(s.id).href, `${labels.next}: ${task(s.id).groupTitle}`, task(s.id).lt, true);
          })}
        </ol>
      )}
    </section>
  );
}
