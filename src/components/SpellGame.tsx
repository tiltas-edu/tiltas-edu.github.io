import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';
import SpeakButton from './SpeakButton';
import { audioId } from '../lib/speech';
import { spellRound, type Item } from '../lib/spell';
import { loadCatalog } from '../lib/catalog';
import { addWord, answer, isDue, loadWords, putWord } from '../lib/mywords';
import { markDay } from '../lib/achievements';

interface Props {
  base: string;
  lang: 'ru' | 'en';
  labels: {
    of: string; ask: string; soFar: string; tiles: string; notThis: string; open: string; listen: string; correct: string; next: string; done: string; again: string;
    add: string; added: string; moved: string; loading: string; offline: string;
  };
}

// "Recall by letters": the meaning is shown, the word is built from tiles. Any help is one tap away; a word
// recalled without help moves its card in "My words" when it was due, a helped one leaves the card as it is.
export default function SpellGame({ base, lang, labels }: Props) {
  const [round, setRound] = useState<Item[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [at, setAt] = useState(0);
  // Indexes of the tiles placed so far, in order.
  const [used, setUsed] = useState<number[]>([]);
  const [wrong, setWrong] = useState<string | null>(null);
  const [helped, setHelped] = useState(false);
  const [score, setScore] = useState(0);
  const [card, setCard] = useState<'none' | 'add' | 'added' | 'moved'>('none');
  const ask = useRef<HTMLHeadingElement>(null);

  const reset = () => { setUsed([]); setWrong(null); setHelped(false); setCard('none'); };
  const start = async () => {
    const c = await loadCatalog(base);
    const mine = Object.values(loadWords());
    const r = spellRound(mine, (c?.top ?? []).map((w) => ({ lt: w.lemma, ru: w.ru, en: w.en })), Date.now());
    setFailed(r.length === 0);
    setRound(r); setAt(0); setScore(0); reset();
  };
  useEffect(() => { start(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (failed) return <p className="callout callout--hint"><Icon name="bulb" /> {labels.offline}</p>;
  if (!round) return <p className="note">{labels.loading}</p>;
  if (at >= round.length) {
    return (
      <div className="goal pop">
        <h2>{labels.done.replace('{n}', String(score)).replace('{total}', String(round.length))}</h2>
        <button type="button" className="btn" onClick={start}><Icon name="flip" /> {labels.again}</button>
      </div>
    );
  }

  const item = round[at];
  const need = item.parts.slice(1);
  const over = used.length === need.length;

  const finish = (clean: boolean) => {
    markDay();
    if (clean) setScore((n) => n + 1);
    const mine = loadWords()[item.lt.toLowerCase()];
    if (!mine) setCard('add');
    else if (clean && isDue(mine, Date.now())) { putWord(answer(mine, true, Date.now())); setCard('moved'); }
    // The practice day may complete a medal.
    window.dispatchEvent(new Event('tiltas:asked'));
  };
  const place = (i: number, clean: boolean) => {
    const now = [...used, i];
    setUsed(now);
    setWrong(null);
    if (now.length === need.length) finish(clean);
  };
  const tap = (i: number) => {
    if (over || used.includes(i)) return;
    if (item.tiles[i] !== need[used.length]) { setWrong(item.tiles[i]); setHelped(true); return; }
    place(i, !helped);
  };
  const open = () => {
    setHelped(true);
    place(item.tiles.findIndex((t, i) => t === need[used.length] && !used.includes(i)), false);
  };
  const next = () => {
    setAt(at + 1);
    reset();
    // The pressed button is gone: the next question gets the focus.
    requestAnimationFrame(() => ask.current?.focus());
  };

  const built = item.parts.slice(0, used.length + 1).join('');
  return (
    <div className="game">
      <p className="note">{labels.of.replace('{n}', String(at + 1)).replace('{total}', String(round.length))}</p>
      <h2 className="game__ask" ref={ask} tabIndex={-1}>{item[lang]}</h2>
      <p className="note">{labels.ask}</p>

      <p className="spell" aria-hidden="true" lang="lt">
        {item.parts.map((p, i) => <span key={i} className={i <= used.length ? 'on' : ''}>{i <= used.length ? p : '\u00a0'.repeat(p.length)}</span>)}
      </p>
      <p className="sr-only" aria-live="polite">{labels.soFar}: <span lang="lt">{built}</span></p>

      {!over && (
        <>
          <div className="spell-tiles" role="group" aria-label={labels.tiles}>
            {item.tiles.map((t, i) => (
              // A placed tile stays in its place, only pale: nothing jumps and the focus is not lost.
              <button key={i} type="button" lang="lt" className={`choice${used.includes(i) ? ' spell-tiles__used' : ''}`} aria-disabled={used.includes(i)} onClick={() => tap(i)}>{t}</button>
            ))}
          </div>
          <div className="row">
            <button type="button" className="btn btn--soft" onClick={open}><Icon name="bulb" /> {labels.open}</button>
            <button type="button" className="btn btn--soft" data-say={audioId(item.lt)} onClick={() => setHelped(true)}><Icon name="sound" /> {labels.listen}</button>
          </div>
        </>
      )}

      <div aria-live="polite">
        {wrong && !over && <p className="callout callout--hint"><Icon name="bulb" /> {labels.notThis.replace('{x}', wrong)}</p>}
        {over && (
          <div className="pop">
            <p className="callout callout--ok"><Icon name="check" /> <strong>{labels.correct}</strong> <span lang="lt">{item.lt}</span> — {item[lang]}. {card === 'moved' && labels.moved}</p>
            <div className="row">
              <SpeakButton word={item.lt} label={labels.listen} />
              <button type="button" className="btn" onClick={next}>{labels.next}</button>
              {card === 'add' && <button type="button" className="btn btn--soft" onClick={() => { addWord({ lemma: item.lt, ru: item.ru, en: item.en }); setCard('added'); }}><Icon name="book" /> {labels.add}</button>}
              {card === 'added' && <span className="badge badge--done"><Icon name="check" /> {labels.added}</span>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
