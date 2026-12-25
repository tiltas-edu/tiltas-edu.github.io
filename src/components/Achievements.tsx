import { useEffect, useState } from 'react';
import Medal from './Medal';
import type { BadgeText } from './MedalRail';
import { BADGES, WEEK_GOAL, daysThisWeek, knownTop, progressOf, type BadgeId, type Facts } from '../lib/achievements';
import { factsFrom, loadCatalog } from '../lib/catalog';

interface Props {
  base: string;
  names: Record<BadgeId, BadgeText>;
  wordsHref: string;
  labels: { knowTop: string; knowTopLead: string; weekGoal: string; weekGoalLead: string; got: string; progress: string; myWords: string };
}

// The medals page: the words meter (the project's main goal), the goal of the week and every medal with how to get it.
export default function Achievements({ base, names, wordsHref, labels }: Props) {
  const [facts, setFacts] = useState<Facts | null>(null);
  const [top, setTop] = useState(100);

  useEffect(() => {
    loadCatalog(base).then((c) => { if (c) { setTop(c.top.length); setFacts(factsFrom(c)); } });
  }, [base]);
  if (!facts) return null;

  const known = knownTop(facts, top);
  const week = Math.min(daysThisWeek(facts.days, Date.now()), WEEK_GOAL);
  const fill = (n: number, total: number) => ({ width: `${(100 * n) / total}%` });

  return (
    <>
      <section className="goal">
        <h2>{labels.knowTop.replace('{n}', String(known)).replace('{total}', String(top))}</h2>
        <span className="meter meter--big"><span className="meter__bar"><span className="meter__fill" style={fill(known, top)} /></span></span>
        <p className="note">{labels.knowTopLead} <a href={wordsHref}>{labels.myWords}</a></p>
      </section>

      <section className="goal">
        <h2>{labels.weekGoal.replace('{n}', String(week)).replace('{total}', String(WEEK_GOAL))}</h2>
        <div className="week-dots" aria-hidden="true">
          {Array.from({ length: WEEK_GOAL }, (_, i) => <span key={i} className={i < week ? 'on' : ''} />)}
        </div>
        <p className="note">{labels.weekGoalLead}</p>
      </section>

      <ul className="medal-grid">
        {BADGES.map((b) => {
          const have = progressOf(b, facts);
          const got = have >= b.goal;
          return (
            <li key={b.id} id={b.id} className={got ? 'got' : ''}>
              <Medal badge={b} have={have} size="big" />
              <strong lang="lt">{b.lt}</strong>
              <span>{names[b.id].name}</span>
              <span className="note">{names[b.id].how}</span>
              <span className={`badge ${got ? 'badge--known' : 'badge--learning'}`}>
                {got ? labels.got : labels.progress.replace('{n}', String(have)).replace('{total}', String(b.goal))}
              </span>
            </li>
          );
        })}
      </ul>
    </>
  );
}
