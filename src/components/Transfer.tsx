import { useEffect, useRef, useState } from 'react';
import { encode as qrEncode } from 'uqr';
import Icon from './Icon';
import { day } from '../lib/progress';
import { QR_MAX_VERSION, applyLocal, decode, encode, isEmpty, readLocal, summary, type Bundle, type Dict, type Summary } from '../lib/transfer';

interface Props {
  /** Absolute path of this page, e.g. /ru/transfer/. */
  path: string;
  dict: Dict;
  labels: {
    fromHere: string; fromHereLead: string; nothing: string; scan: string; tooBig: string;
    copy: string; copied: string; copyFail: string; link: string; share: string; download: string;
    toHere: string; toHereLead: string; upload: string; found: string; add: string; added: string; bad: string; cancel: string;
    tasks: string; words: string; asked: string; days: string;
  };
}

/** A QR code as one SVG path, drawn in the QR tokens (black on white in every theme). */
function Qr({ text, label }: { text: string; label: string }) {
  const { data, size } = qrEncode(text, { ecc: 'L', maxVersion: QR_MAX_VERSION, border: 2 });
  let d = '';
  data.forEach((row, y) => row.forEach((on, x) => { if (on) d += `M${x} ${y}h1v1h-1z`; }));
  return (
    <svg className="qr" viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} shapeRendering="crispEdges">
      <path d={d} fill="currentColor" />
    </svg>
  );
}

function fitsQr(text: string) {
  try { qrEncode(text, { ecc: 'L', maxVersion: QR_MAX_VERSION }); return true; } catch { return false; }
}

function Counts({ s, labels }: { s: Summary; labels: Props['labels'] }) {
  const rows: [number, string][] = [
    [s.tasks, labels.tasks.replace('{solved}', String(s.solved))],
    [s.words, labels.words.replace('{known}', String(s.known))],
    [s.asked, labels.asked],
    [s.days, labels.days],
  ];
  return <ul>{rows.filter(([n]) => n > 0).map(([n, t]) => <li key={t}>{t}: <strong>{n}</strong></li>)}</ul>;
}

// Progress to another device: a link with everything inside (#p=…), its QR code and a file; and back, merged.
export default function Transfer({ path, dict, labels }: Props) {
  const [here, setHere] = useState<Bundle | null>(null);
  const [link, setLink] = useState('');
  const [copied, setCopied] = useState<'no' | 'yes' | 'failed'>('no');
  const [incoming, setIncoming] = useState<Bundle | null>(null);
  const [state, setState] = useState<'idle' | 'bad' | 'added'>('idle');
  const fileRef = useRef<HTMLInputElement>(null);

  const refresh = async () => {
    const b = readLocal();
    setHere(b);
    setLink(isEmpty(b) ? '' : `${location.origin}${path}#p=${await encode(b, dict)}`);
  };

  useEffect(() => {
    refresh();
    // Opened from a QR code or a link (also pasted into this very tab): read what it brings, add it only on a tap.
    const read = () => {
      if (!/[#&]p=/.test(location.hash)) return;
      decode(location.hash, dict).then((b) => {
        setIncoming(b);
        setState(b ? 'idle' : 'bad');
        // A broken code leaves the address bar too: nothing to keep from it.
        if (!b) history.replaceState(null, '', location.pathname);
      });
    };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);

  if (!here) return null;

  const forget = () => {
    setIncoming(null);
    // The code leaves the address bar, so it is not shared again by accident.
    history.replaceState(null, '', location.pathname);
  };
  const add = () => {
    if (!incoming) return;
    applyLocal(incoming);
    forget();
    setState('added');
    refresh();
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); setCopied('yes'); } catch { setCopied('failed'); }
  };
  const share = () => navigator.share({ title: 'Tiltas', url: link }).catch(() => { /* closed */ });
  const download = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([`${link}\n`], { type: 'text/plain' }));
    a.download = `tiltas-${day(Date.now())}.txt`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const upload = async (f: File | undefined) => {
    if (!f) return;
    const b = await decode(await f.text(), dict);
    setState(b ? 'idle' : 'bad');
    setIncoming(b);
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <>
      {incoming && (
        <section className="callout callout--hint transfer-box" aria-live="polite">
          <h2><Icon name="devices" /> {labels.found}</h2>
          <Counts s={summary(incoming)} labels={labels} />
          <div className="row">
            <button type="button" className="btn" onClick={add}><Icon name="check" /> {labels.add}</button>
            <button type="button" className="btn btn--soft" onClick={forget}>{labels.cancel}</button>
          </div>
        </section>
      )}
      {state === 'added' && <p className="callout callout--ok transfer-box" role="status"><Icon name="check" /> {labels.added}</p>}
      {state === 'bad' && <p className="callout callout--hint transfer-box" role="status"><Icon name="bulb" /> {labels.bad}</p>}

      <section className="transfer-box">
        <h2>{labels.fromHere}</h2>
        {link ? (
          <>
            <p>{labels.fromHereLead}</p>
            <Counts s={summary(here)} labels={labels} />
            {fitsQr(link) ? <><p>{labels.scan}</p><Qr text={link} label={labels.scan} /></> : <p className="note">{labels.tooBig}</p>}
            <div className="row">
              <button type="button" className="btn" onClick={copy}><Icon name="link" /> {copied === 'yes' ? labels.copied : labels.copy}</button>
              {'share' in navigator && <button type="button" className="btn btn--soft" onClick={share}><Icon name="link" /> {labels.share}</button>}
              <button type="button" className="btn btn--soft" onClick={download}><Icon name="download" /> {labels.download}</button>
            </div>
            {/* The clipboard was refused: the link itself, selected, to copy by hand. */}
            {copied === 'failed' && (
              <div className="transfer-copy" role="status">
                <p>{labels.copyFail}</p>
                <label>
                  <span className="sr-only">{labels.link}</span>
                  <input type="text" readOnly value={link} onFocus={(e) => e.currentTarget.select()} ref={(el) => el?.select()} />
                </label>
              </div>
            )}
          </>
        ) : <p className="note">{labels.nothing}</p>}
      </section>

      <section className="transfer-box">
        <h2>{labels.toHere}</h2>
        <p>{labels.toHereLead}</p>
        <label className="btn btn--soft">
          <Icon name="upload" /> {labels.upload}
          <input ref={fileRef} type="file" accept=".txt,text/plain" className="sr-only" onChange={(e) => upload(e.target.files?.[0])} />
        </label>
      </section>
    </>
  );
}
