import { useEffect, useState } from 'react';
import Icon from './Icon';
import { loadAll, type Log } from '../lib/progress';
import { homeBridge, nowAt, plank, stretch, sway } from '../lib/bridge';
import type { TodayTask } from '../lib/today';

export interface BridgeTask extends TodayTask { href: string; lt: string; groupTitle: string }
interface Props {
  /** Tasks of one group, or of all of them on the home page (`home`): it then picks the bridge itself. */
  tasks: BridgeTask[];
  home?: { size: number; hrefs: Record<string, string> };
  labels: { start: string; again: string; count: string; ready: string; all: string; laid: string; choose: string };
}

// A group of tasks as planks over the water: laid ones are solved, the green one is next, dashed ones wait.
// Every plank is a link, nothing is locked: tomorrow's test may be about the last one.
export default function Bridge({ tasks, home, labels }: Props) {
  const [logs, setLogs] = useState<Record<string, Log | null>>({});
  const [read, setRead] = useState(false);
  useEffect(() => {
    const load = () => { setLogs(loadAll(tasks.map((t) => t.id))); setRead(true); };
    load();
    const shown = (e: PageTransitionEvent) => { if (e.persisted) load(); };
    window.addEventListener('pageshow', shown);
    window.addEventListener('storage', load);
    return () => { window.removeEventListener('pageshow', shown); window.removeEventListener('storage', load); };
  }, [tasks]);

  if (home && !read) return null;
  const group = home ? homeBridge(tasks, logs, Date.now()) : tasks[0].group;
  if (!group) return <p className="callout callout--ok"><Icon name="check" /> {labels.ready}</p>;
  const items = tasks.filter((t) => t.group === group);
  const at = nowAt(items.map((t) => t.id), logs);
  const laid = items.filter((t) => plank(logs[t.id]) === 'laid').length;
  const [from, to] = home ? stretch(items.length, at, home.size) : [0, items.length];
  const shown = items.slice(from, to);
  const x = (i: number, side: number) => (sway(from + i) * 0.12 + side).toFixed(1);
  // One step per plank; the ropes join their middles near both ends (a plank is 88% wide, 12% is the sway).
  const rope = (side: number) => shown.map((_, i) => `${i ? 'L' : 'M'}${x(i, side)} ${i * 10 + 5}`).join(' ');

  return (
    <section className="bridge" aria-label={items[0].groupTitle}>
      <div className="bridge__bank">
        {home ? <h2>{items[0].groupTitle}</h2> : null}
        <span className="bridge__count">{at < 0 ? labels.ready : labels.count.replace('{n}', String(laid)).replace('{total}', String(items.length))}</span>
      </div>
      <div className="bridge__water">
        <svg className="bridge__ropes" viewBox={`0 0 100 ${shown.length * 10}`} preserveAspectRatio="none" aria-hidden="true">
          <path d={`${rope(8)} ${rope(80)}`} vectorEffect="non-scaling-stroke" />
        </svg>
        <ol start={from + 1}>
          {shown.map((t, i) => {
            const st = plank(logs[t.id]);
            const now = from + i === at;
            return (
              <li key={t.id}>
                <a href={t.href} className={`span span--${st}${now ? ' span--now' : ''}`} style={{ marginLeft: `${(sway(from + i) * 0.12).toFixed(1)}%` }} aria-current={now ? 'step' : undefined}>
                  <span className="span__n">{st === 'laid' ? <Icon name="check" /> : from + i + 1}</span>
                  <span className="span__txt">
                    {st === 'laid' && <span className="sr-only">{labels.laid}: </span>}
                    {now && <strong>{st === 'again' ? labels.again : labels.start}</strong>}
                    {!now && st === 'again' && <span className="sr-only">{labels.again}: </span>}
                    <span className="span__lt" lang="lt">{t.lt}</span>
                  </span>
                </a>
              </li>
            );
          })}
        </ol>
      </div>
      <div className="bridge__bank bridge__bank--far">
        {home && (
          <>
            {shown.length < items.length && <a href={home.hrefs[group]}>{labels.all}</a>}
            <a href="#subjects">{labels.choose}</a>
          </>
        )}
      </div>
    </section>
  );
}
