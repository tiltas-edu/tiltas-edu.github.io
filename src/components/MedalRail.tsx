import { useEffect, useState } from 'react';
import Icon from './Icon';
import Medal from './Medal';
import { BADGES, earned, loadSeen, progressOf, saveSeen, type BadgeId, type Facts } from '../lib/achievements';
import { factsFrom, loadCatalog } from '../lib/catalog';

export interface BadgeText { name: string; how: string }
interface Props {
  base: string;
  lang: 'ru' | 'en';
  href: string;
  /** The achievements page shows the medals itself: no rail there, only the notice. */
  rail: boolean;
  names: Record<BadgeId, BadgeText>;
  labels: { medals: string; of: string; newMedal: string; all: string; close: string };
}

// Medals on every page: a column at the side on wide screens, a small "3 of 8" pill in the header on phones,
// and a notice when a new medal is earned (on any page, right after the answer or the word card that earned it);
// the notice stays until it is closed.
export default function MedalRail({ base, lang, href, rail, names, labels }: Props) {
  const [facts, setFacts] = useState<Facts | null>(null);
  const [fresh, setFresh] = useState<BadgeId[]>([]);

  useEffect(() => {
    let alive = true;
    const update = async () => {
      const c = await loadCatalog(base);
      if (!c || !alive) return;
      const f = factsFrom(c);
      setFacts(f);
      const got = earned(f);
      const seen = loadSeen();
      // The first visit after medals appeared: what was already earned is shown, not announced.
      if (seen === null) return saveSeen(got);
      const added = got.filter((id) => !seen.includes(id));
      if (added.length) {
        saveSeen([...seen, ...added]);
        setFresh((x) => [...x, ...added]);
      }
    };
    update();
    const evs = ['tiltas:check', 'tiltas:words', 'tiltas:asked', 'storage'];
    for (const e of evs) window.addEventListener(e, update);
    return () => { alive = false; for (const e of evs) window.removeEventListener(e, update); };
  }, [base]);

  // The place of the pill is kept (also in the built page), so the header does not jump when the medals are counted.
  if (!facts) {
    return (
      <span className={`medal-pill medal-pill--wait${rail ? ' medal-pill--rail' : ''}`} aria-hidden="true">
        <Icon name="medal" /> <span className="medal-pill__lbl">{labels.medals}</span> 0/{BADGES.length}
      </span>
    );
  }
  const have = (b: (typeof BADGES)[number]) => progressOf(b, facts);
  const count = BADGES.filter((b) => have(b) >= b.goal).length;
  const of = labels.of.replace('{n}', String(count)).replace('{total}', String(BADGES.length));
  const title = (b: (typeof BADGES)[number]) => `${b.lt} — ${names[b.id].name}. ${names[b.id].how} (${have(b)}/${b.goal})`;
  const news = BADGES.filter((b) => fresh.includes(b.id));

  return (
    <>
      <a className={`medal-pill${rail ? ' medal-pill--rail' : ''}`} href={href} aria-label={`${labels.medals}: ${of}`}>
        <Icon name="medal" /> <span className="medal-pill__lbl">{labels.medals}</span> {count}/{BADGES.length}
      </a>
      {rail && (
        <aside className="medal-rail" aria-label={labels.medals}>
          <a className="medal-rail__head" href={href}>{labels.medals}<span>{of}</span></a>
          <ul>
            {BADGES.map((b) => (
              <li key={b.id}>
                <a href={`${href}#${b.id}`} aria-label={title(b)}>
                  <Medal badge={b} have={have(b)} />
                  {/* What the medal is for, on hover and keyboard focus (the link label already says it to a screen reader). */}
                  <span className="medal-tip" aria-hidden="true">
                    <strong lang="lt">{b.lt}</strong>
                    <span className="medal-tip__name">{names[b.id].name}</span>
                    <span>{names[b.id].how}</span>
                    <span className="medal-tip__have">{have(b)} / {b.goal}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </aside>
      )}
      <div className="medal-news" aria-live="polite">
        {news.length > 0 && (
          <div className="medal-news__card pop" lang={lang}>
            {news.map((b) => (
              <div key={b.id} className="medal-news__row">
                <Medal badge={b} have={b.goal} size="big" />
                <div>
                  <div className="note">{labels.newMedal}</div>
                  {/* Stays until closed (no timer): a slow reader in a second language must not miss it. */}
                  <strong className="medal-news__name">{names[b.id].name}</strong>
                  <div lang="lt" className="medal-news__lt">{b.lt}</div>
                </div>
              </div>
            ))}
            <div className="row">
              <a className="btn" href={href}>{labels.all}</a>
              <button type="button" className="btn btn--soft btn--icon" aria-label={labels.close} onClick={() => setFresh([])}><Icon name="x" /></button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
