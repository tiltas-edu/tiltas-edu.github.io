import { useEffect, useRef, useState } from 'react';
import Flashcards from './Flashcards';
import Icon from './Icon';
import SpeakButton from './SpeakButton';
import { GROUPS, forSubject, inGroup, studyDeck, type Filter, type Group, type RankedWord } from '../lib/pos';

const PREVIEW = 3;

interface Props {
  words: RankedWord[];
  total: number;
  // Subjects with their task counts, most tasks first.
  subjects: { id: string; label: string; tasks: number }[];
  lang: 'ru' | 'en';
  labels: Record<Filter, string> & {
    inTasks: string; more: string; study: string; back: string; allSubjects: string; bySubject: string; byPos: string;
  };
  cardLabels: React.ComponentProps<typeof Flashcards>['labels'];
}

// Share of tasks with the word, drawn like a laptop battery with the percent inside.
function Battery({ share, label }: { share: number; label: string }) {
  const pct = Math.round(share * 100);
  const text = pct < 1 ? '<1%' : `${pct}%`;
  return (
    <span className="battery" role="img" aria-label={label} title={label}>
      <span className="battery__txt" aria-hidden="true">{text}</span>
      <span className="battery__fill" style={{ width: `${Math.max(pct, 1)}%` }} aria-hidden="true">
        <span className="battery__txt">{text}</span>
      </span>
    </span>
  );
}

export default function WordRanking({ words: allWords, total: allTotal, subjects, lang, labels, cardLabels }: Props) {
  const [subject, setSubject] = useState<string | null>(null);
  const [chosen, setChosen] = useState<Filter>('all');
  const [studying, setStudying] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

  // Changing the view removes the pressed button, so move focus and scroll to the new content.
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    top.current?.focus();
    top.current?.scrollIntoView();
  }, [chosen, studying]);

  const inTasks = (w: RankedWord) => labels.inTasks.replace('{count}', String(w.tasks)).replace('{total}', String(total));
  const words = forSubject(allWords, subject);
  const total = subjects.find((s) => s.id === subject)?.tasks ?? allTotal;
  const groups = GROUPS.filter((g) => inGroup(words, g).length > 0);
  // A part of speech the chosen subject lacks falls back to "all".
  const filter: Filter = chosen === 'all' || groups.includes(chosen) ? chosen : 'all';
  const deck = studyDeck(words, filter);

  const list = (group: Group, limit?: number) => (
    <ol className="words">
      {inGroup(words, group).slice(0, limit).map((w, i) => (
        <li className="word" key={`${w.pos}:${w.lemma}`}>
          <span className="word__rank">{i + 1}</span>
          <span>
            <span className="said"><SpeakButton word={w.lemma} label={cardLabels.listen} /><strong lang="lt">{w.lemma}</strong></span>
            {w.forms.some((f) => f !== w.lemma) && <small lang="lt">{w.forms.join(', ')}</small>}
          </span>
          <span>{w[lang]}</span>
          <span className="word__freq"><Battery share={w.tasks / total} label={inTasks(w)} /></span>
        </li>
      ))}
    </ol>
  );

  if (studying) {
    const terms = deck.map((w) => ({ lt: w.lemma, ru: w.ru, en: w.en, hint: inTasks(w), forms: w.forms.join(', ') }));
    return (
      <div className="ranking" ref={top} tabIndex={-1}>
        <button className="btn btn--soft" type="button" onClick={() => { moved.current = true; setStudying(false); }}>
          ← {labels.back}
        </button>
        <Flashcards terms={terms} lang={lang} labels={cardLabels} />
      </div>
    );
  }

  return (
    <div className="ranking" ref={top} tabIndex={-1}>
      <button className="btn" type="button" onClick={() => { moved.current = true; setStudying(true); }}>
        <Icon name="flip" /> {labels.study}: {deck.length}
      </button>
      {subjects.length > 1 && (
        <div className="tabs tabs--scroll" role="group" aria-label={labels.bySubject}>
          {[{ id: null, label: labels.allSubjects }, ...subjects].map((s) => (
            <button key={s.id ?? 'all'} className="tab" type="button" aria-pressed={subject === s.id} onClick={() => setSubject(s.id)}>
              {s.label}
            </button>
          ))}
        </div>
      )}
      <div className="tabs tabs--scroll" role="group" aria-label={labels.byPos}>
        {(['all', ...groups] as Filter[]).map((f) => (
          <button key={f} className="tab" type="button" aria-pressed={filter === f} onClick={() => setChosen(f)}>
            {labels[f]}
          </button>
        ))}
      </div>
      {filter !== 'all'
        ? list(filter)
        : groups.map((group) => (
            <section key={group}>
              <h2>{labels[group]}</h2>
              {list(group, PREVIEW)}
              {inGroup(words, group).length > PREVIEW && (
                <button className="btn btn--soft words__more" type="button" onClick={() => { moved.current = true; setChosen(group); }}>
                  {labels.more}<span className="sr-only">: {labels[group]}</span>
                </button>
              )}
            </section>
          ))}
    </div>
  );
}
