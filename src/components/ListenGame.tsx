import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';
import Marked from './Marked';
import SpeakButton from './SpeakButton';
import { audioId } from '../lib/speech';
import { listenRound, loadListen, markListen, pairId, type Item, type Pair } from '../lib/listen';
import { markDay } from '../lib/achievements';
import { addWord, hasWord } from '../lib/mywords';

interface Props {
  pairs: Pair[];
  lang: 'ru' | 'en';
  labels: {
    of: string; listen: string; which: string; whichSilent: string; meaning: string; notThis: string; compare: string; options: string;
    correct: string; next: string; done: string; again: string; silent: string; withSound: string; add: string; added: string;
  };
}

// "By ear": hear one of two look-alike words, say which, then what it means. Without sound the translation is
// shown instead, so the game also works for a child who cannot hear or in a quiet place.
export default function ListenGame({ pairs, lang, labels }: Props) {
  const [round, setRound] = useState<Item[]>([]);
  const [at, setAt] = useState(0);
  const [step, setStep] = useState<'word' | 'meaning' | 'done'>('word');
  const [tried, setTried] = useState<string[]>([]);
  const [clean, setClean] = useState(true);
  const [score, setScore] = useState(0);
  const [silent, setSilent] = useState(false);
  const [saved, setSaved] = useState(false);
  const play = useRef<HTMLButtonElement>(null);
  const moved = useRef(false);

  const start = () => { setRound(listenRound(pairs, loadListen())); setAt(0); setScore(0); reset(); };
  const reset = () => { setStep('word'); setTried([]); setClean(true); };
  useEffect(start, []); // eslint-disable-line react-hooks/exhaustive-deps

  // After "Next" the new word is said at once (the tap allows the sound) and the focus moves to its button.
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    play.current?.focus();
    play.current?.click();
  }, [at, round]);

  if (!round.length) return null;
  if (at >= round.length) {
    return (
      <div className="goal pop">
        <h2>{labels.done.replace('{n}', String(score)).replace('{total}', String(round.length))}</h2>
        <button type="button" className="btn" onClick={() => { moved.current = true; start(); }}><Icon name="flip" /> {labels.again}</button>
      </div>
    );
  }

  const item = round[at];
  const word = item.pair[item.said];
  const other = item.pair[1 - item.said];

  const finish = () => {
    setStep('done');
    setSaved(hasWord(word.lt));
    markDay();
    if (clean) { setScore((n) => n + 1); if (!silent) markListen(pairId(item.pair)); }
    // The practice day may complete a medal.
    window.dispatchEvent(new Event('tiltas:asked'));
  };
  const wrong = (key: string) => { setTried((t) => [...t, key]); setClean(false); };
  const pickWord = (lt: string) => {
    if (lt !== word.lt) return wrong(lt);
    setTried([]);
    if (silent) finish(); else setStep('meaning');
  };
  const pickMeaning = (m: string) => (m === word[lang] ? finish() : wrong(m));
  const said = (w: typeof word, like: string) => <strong lang="lt"><Marked text={w.lt} like={[like]} /></strong>;

  return (
    <div className="game">
      <p className="note">{labels.of.replace('{n}', String(at + 1)).replace('{total}', String(round.length))}</p>
      {silent
        ? <p className="game__ask">{word[lang]}</p>
        : <button ref={play} type="button" className="btn game__play" data-say={audioId(word.lt)}><Icon name="sound" /> {labels.listen}</button>}

      <h2>{silent ? labels.whichSilent : labels.which}</h2>
      {step === 'word' ? (
        <div className="choices" role="group" aria-label={labels.options}>
          {item.shown.map((w) => (
            <button key={w.lt} type="button" lang="lt" className={`choice${tried.includes(w.lt) ? ' choice--off' : ''}`}
              disabled={tried.includes(w.lt)} onClick={() => pickWord(w.lt)}>{w.lt}</button>
          ))}
        </div>
      ) : <p className="callout callout--ok"><Icon name="check" /> {said(word, other.lt)}</p>}

      {step !== 'word' && !silent && (
        <>
          <h2>{labels.meaning}</h2>
          {step === 'meaning' ? (
            <div className="choices" role="group" aria-label={labels.options}>
              {item.meanings.map((m) => (
                <button key={m.lt} type="button" className={`choice${tried.includes(m[lang]) ? ' choice--off' : ''}`}
                  disabled={tried.includes(m[lang])} onClick={() => pickMeaning(m[lang])}>{m[lang]}</button>
              ))}
            </div>
          ) : <p className="callout callout--ok"><Icon name="check" /> {word[lang]}</p>}
        </>
      )}

      <div aria-live="polite">
        {step === 'word' && tried.length > 0 && (
          <div className="callout callout--hint">
            <p><Icon name="bulb" /> {labels.notThis}</p>
            {silent ? <p>{said(other, word.lt)} — {other[lang]}</p> : (
              <ul className="game__pair">
                {item.shown.map((w) => <li key={w.lt}><SpeakButton word={w.lt} label={labels.listen} /> {said(w, w === word ? other.lt : word.lt)}</li>)}
              </ul>
            )}
          </div>
        )}
        {step === 'meaning' && tried.length > 0 && (() => {
          const last = item.meanings.find((m) => m[lang] === tried[tried.length - 1])!;
          return <p className="callout callout--hint"><Icon name="bulb" /> {last[lang]} — <span lang="lt">{last.lt}</span>. {labels.notThis}</p>;
        })()}
        {step === 'done' && (
          <div className="pop">
            <p><strong>{labels.correct}</strong> {labels.compare}</p>
            <ul className="game__pair">
              {[word, other].map((w) => <li key={w.lt}><SpeakButton word={w.lt} label={labels.listen} /> <span>{said(w, w === word ? other.lt : word.lt)} — {w[lang]}</span></li>)}
            </ul>
            <div className="row">
              <button type="button" className="btn" onClick={() => { moved.current = !silent; setAt(at + 1); reset(); }}>{labels.next}</button>
              {saved
                ? <span className="badge badge--done"><Icon name="check" /> {labels.added}</span>
                : <button type="button" className="btn btn--soft" onClick={() => { addWord({ lemma: word.lt, ru: word.ru, en: word.en }); setSaved(true); }}><Icon name="book" /> {labels.add}</button>}
            </div>
          </div>
        )}
      </div>

      {step === 'word' && (
        <p><button type="button" className="btn btn--soft" onClick={() => { setSilent(!silent); reset(); }}>{silent ? labels.withSound : labels.silent}</button></p>
      )}
    </div>
  );
}
