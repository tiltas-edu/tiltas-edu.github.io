import Icon from './Icon';
import type { Badge } from '../lib/achievements';

// A round medal in the badge colour once earned; before that a grey face with a ring that fills up.
export default function Medal({ badge, have, size = 'small' }: { badge: Badge; have: number; size?: 'small' | 'big' }) {
  const got = have >= badge.goal;
  const p = Math.min(have / badge.goal, 1);
  const style = { '--medal': `var(--c-${badge.color})`, '--p': String(p) } as React.CSSProperties;
  return (
    <span className={`medal medal--${size}${got ? ' medal--got' : ''}`} style={style} aria-hidden="true">
      {!got && (
        <svg className="medal__ring" viewBox="0 0 36 36">
          <circle cx="18" cy="18" r="16" pathLength={100} />
          {p > 0 && <circle cx="18" cy="18" r="16" pathLength={100} className="medal__fill" style={{ strokeDasharray: `${p * 100} 100` }} />}
        </svg>
      )}
      <span className="medal__face"><Icon name={badge.icon} /></span>
    </span>
  );
}
