import { useEffect, useState } from 'react';
import Icon from './Icon';
import SpeakButton from './SpeakButton';
import type { Entry, Token } from '../lib/lookup';
import { addWord, hasWord, removeWord } from '../lib/mywords';

interface Props {
  tokens: Token[];
  entries: Entry[];
  /** Recording of the whole text (`taskAudio`); none for a text with a gap to fill in. */
  say?: string;
  lang: 'ru' | 'en';
  /** Real textbook tasks the frequency list was counted on. */
  total: number;
  myWordsHref: string;
  labels: { tapHint: string; inTasks: string; add: string; added: string; remove: string; open: string; close: string; listen: string; listenTask: string; stop: string };
}

// The task text with every known word as a button: a tap shows its dictionary form and translation
// under the text, and adds it to "My words" on request. Unknown words stay plain text.
export default function TapText({ tokens, entries, say, lang, total, myWordsHref, labels }: Props) {
  const [open, setOpen] = useState<number | null>(null);
  const [saved, setSaved] = useState(false);
  const e = open === null ? null : entries[open];

  useEffect(() => {
    if (!e) return;
    const sync = () => setSaved(hasWord(e.lemma));
    sync();
    window.addEventListener('tiltas:words', sync);
    window.addEventListener('storage', sync);
    return () => { window.removeEventListener('tiltas:words', sync); window.removeEventListener('storage', sync); };
  }, [e]);

  // Another task or another page: the reading of this one stops.
  useEffect(() => () => { if (say) window.dispatchEvent(new Event('tiltas:hush')); }, [say]);

  const word = (tok: Token, i: number) =>
    tok.w === undefined ? tok.t : (
      <button key={i} type="button" className="tap-word" aria-pressed={open === tok.w} aria-controls="word-card"
        onClick={() => setOpen(open === tok.w ? null : tok.w!)}>{tok.t}</button>
    );

  // A key phrase ("Kai buvome maži") is one highlight, spaces included, not a pill per word and per space.
  const runs: { mark: boolean; toks: [Token, number][] }[] = [];
  tokens.forEach((tok, i) => {
    const last = runs[runs.length - 1];
    if (last && last.mark === !!tok.mark) last.toks.push([tok, i]);
    else runs.push({ mark: !!tok.mark, toks: [[tok, i]] });
  });
  const text = runs.map((r, k) => {
    const inner = r.toks.map(([tok, i]) => word(tok, i));
    return r.mark ? <mark key={`m${k}`}>{inner}</mark> : inner;
  });

  return (
    <>
      <p className="task-lt" lang="lt">{text}</p>
      {say && (
        <p className="say-task">
          <button type="button" className="btn btn--soft say" data-say={say} data-say-toggle>
            <Icon name="sound" /> <span className="say__play">{labels.listenTask}</span><span className="say__stop">{labels.stop}</span>
          </button>
        </p>
      )}
      <p className="note tap-hint">{labels.tapHint}</p>
      <div id="word-card" aria-live="polite">
        {e && (
          <div className="word-card pop">
            <div className="word-card__head">
              <strong lang="lt">{e.lemma}</strong>
              <SpeakButton word={e.lemma} label={labels.listen} />
              <button type="button" className="btn btn--soft btn--icon" aria-label={labels.close} onClick={() => setOpen(null)}><Icon name="x" /></button>
            </div>
            <div className="word-card__tr">{e[lang]}</div>
            {e.tasks !== undefined && (
              <div className="note">{labels.inTasks.replace('{count}', String(e.tasks)).replace('{total}', String(total))}</div>
            )}
            <div className="row">
              {saved ? (
                <>
                  <span className="badge badge--done"><Icon name="check" /> {labels.added}</span>
                  <a className="btn btn--soft" href={myWordsHref}><Icon name="book" /> {labels.open}</a>
                  <button type="button" className="btn btn--soft" onClick={() => removeWord(e.lemma)}>{labels.remove}</button>
                </>
              ) : (
                <button type="button" className="btn" onClick={() => addWord(e)}><Icon name="book" /> {labels.add}</button>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
