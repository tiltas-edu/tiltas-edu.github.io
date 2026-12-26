// The games in the order they are shown: on /games/ and on the home page.
import type { t } from '../i18n/ui';

export const gameList = (tr: ReturnType<typeof t>) => [
  { href: 'listen', icon: 'sound', title: tr.gameListen, lead: tr.gameListenLead },
  { href: 'spell', icon: 'book', title: tr.gameSpell, lead: tr.gameSpellLead },
  { href: 'word', icon: 'bulb', title: tr.gameWord, lead: tr.gameWordLead },
  { href: 'order', icon: 'math', title: tr.gameOrder, lead: tr.gameOrderLead },
  { href: 'plot', icon: 'math', title: tr.gamePlot, lead: tr.gamePlotLead },
  { href: 'explain', icon: 'family', title: tr.gameExplain, lead: tr.gameExplainLead },
] as const;
