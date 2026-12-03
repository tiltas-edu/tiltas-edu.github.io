# Tiltas: project rules for Claude Code

Open-source site (Astro 7 + React islands, GitHub Pages) that helps RU/EN-speaking schoolchildren (grades 1–8, Lithuania first) with the school curriculum, vocabulary and understanding Eduka-style tasks.

## Commands
- `npm install`, `npx astro dev` (preview), `npm run check`, `npm test` and `npm run build` (all must pass before finishing; CI runs them on every PR). `npm test` also checks every task: its answer passes, its listed mistakes do not, and choice tasks offer them all.
- Subpath build check: `SITE=https://<owner>.github.io BASE=/<repo> npx astro build`.
- `node scripts/check-links.mjs`: checks links in `src/content/resources/`. SKIP means a bot check (Cloudflare) blocked it: open that link by hand.

## Content rules
- Tasks are ORIGINAL, written for Tiltas in the same wording patterns as Eduka. Never paste Eduka text verbatim (copyright).
- Task JSON: lt text, ru/en translation, step-by-step solution, answer, check values, keywords, group (section on the subject page), level 1–3 and `mistakes` (typical wrong answers, each with a calm ru/en hint). Optional `choices` (Lithuanian options) turns the task into a pick-one; `check` and `mistakes` then hold option texts. Optional `pairs` (`{lt, to}`, 3+) makes a "Sujunk" match task (`src/lib/pairs.ts`): tap a line, then its option; options are mixed by task id; `check` stays empty, `answer` is "left → right; …" and each mistake is one wrong link "left → right"; it needs no `scheme`. Maths tasks also need `scheme` (shape / bar / tree / road, see `src/lib/scheme.ts`; `find: true` marks what is asked, shown as "?" in the hint) and `see` (visual pages that show the idea). Hints open one at a time: scheme, first step, solution; a wrong answer opens the scheme. Glossary terms: lt/ru/en + optional note and `like` (look-alike words such as plotas / plotis; the differing letters get marked, and `npm test` fails if two look-alike words in one glossary are not linked).
- Subjects with tasks and their groups live in `src/lib/subjects.ts`; each group needs a `group_<id>` title in `src/i18n/ui.ts`.
- Every user-facing string exists in ru and en (`src/i18n/ui.ts`, content `{ru,en}` fields); the visual maths pages use `src/i18n/visual.ts`).
- Visual maths (`/<lang>/math/column|formulas|times-table|units|fractions/`): column layouts come from `src/lib/column.ts`, the units ladder (mm…km, mg…t with cnt, ml…m³, s…para) from `src/lib/units.ts`, fraction names and parts from `src/lib/fraction.ts` (all pure and tested); keep the Lithuanian term names (dėmuo, dalmuo, …) next to every part. Every explanation there is Lithuanian first with the ru/en translation under it (`Bi`, `lt` in `column.ts` texts, `visualLt`); the "Hide translation" button (`NativeToggle`) hides `.native` site-wide.
- Main goal: pupils understand Lithuanian task wording. Task pages show "Words from the task" (the topic, `task-wording` and `small-words` glossaries) and "Common task words" (`wordsInText` in `src/lib/pos.ts`: ranked words from `src/data/word-frequency.json` that appear in the text, with "in N of M"). A frequent word that needs a note (meaning changes the task) goes into `small-words` or `task-wording`.
- Tap a word: the task text is split at build time by `tokenize` (`src/lib/lookup.ts`: a frequency form or dictionary form first, then one-word terms of the page's glossaries, then a ranked noun/verb/adjective/numeral/pronoun as its base + a known ending ("pirmasis", "gausime", "metų"), then a unit right after a number; names inside a sentence and words that never change (vakar, dar, pas) match only as written) and rendered by `TapText`; a tap shows the dictionary form, translation and "in N of M", and can add the word to "My words" (`/<lang>/my-words/`, `src/lib/mywords.ts`, key `tiltas:words`, Leitner boxes: today, 1, 3, 7, 21 days; box 3+ counts as known).
- "What is asked?" trainer (`/<lang>/asked/`, `src/lib/asked.ts`): a round of up to 10 tasks that have an `asked` block (`what` in ru/en, 2+ `traps` each with a calm hint, optional `unit` + `units` options + `unitHint`); the child only picks what the question asks, then the unit, and solves nothing. `npm test` checks that the unit is the one of `answer`. Tasks not yet right at the first try come first.
- Medals (`src/lib/achievements.ts`, pure and tested): badges for learning habits only (first task, words added/learned, tasks solved without opening the translation, a mistake fixed on a later day, 3 practice days in a week, a whole group solved, 10 trainer tasks right at the first try). No speed points, leaderboards or streaks that break; a medal is never lost. `MedalRail` (in the layout) shows them at the side on wide screens and as an "N/9" pill in the header on phones, and announces a new one; `/<lang>/achievements/` shows "I know N of 100 most frequent words", the goal of the week and every medal. Page-independent data comes from `/catalog.json` (task groups, top 100 words). Keys: `tiltas:days`, `tiltas:badges`, `tiltas:asked`.
- Progress lives only in the browser (`src/lib/progress.ts`, key `tiltas:log:<task>`): review = wrong and not solved, recheck = solved with a hint or after a mistake (solve again on another day without help), solved. Subject and home pages show "N of M" meters; "My mistakes" (`/<lang>/review/`) lists review and recheck tasks, weak groups and a reset.
- Progress transfer (`/<lang>/transfer/`, `src/lib/transfer.ts`, pure parts tested): no account and no server. Everything a browser remembers (task logs, "My words", practice days, seen medals, trainer) is packed into compact JSON, deflated and base64url-encoded into a link `…/transfer/#p=<code>` (the fragment never reaches a server), shown as a QR code (black on white, `--qr-*` tokens; only up to QR version 27, larger progress goes as the link or a `.txt` file). Words travel as bare lemmas when the page dictionary (frequency words, glossaries, units) has the same translation. Opening it on another device MERGES, never replaces: the newer answer of a task wins (mistakes and "own" kept from both), the word card that went further wins, days, medals and trainer tasks are joined. A new storage key must be added to `readLocal`/`applyLocal` there.
- Add a `checked: YYYY-MM-DD` to a resource only after a human opened the link.
- Math example logic: rectangle b = P:2 − a, S = a·b; square side = P:4; 4 notebook cells = 1 cm².

## Design rules (see DESIGN.md)
- Use tokens from `src/styles/tokens.css`; no hard-coded colours or sizes in components. Pastel is the default palette; extra palettes (`src/lib/palettes.ts`, picked in the footer) only override `--c-*` tokens in `src/styles/palettes.css`, light block then dark block, and must pass the same AA test.
- Friendly "soft game" style, no mascot, logo and icons only (`components/icons.ts`, no emoji in UI).
- Two bands via `data-band` (junior 1–4, senior 5–8); components must not branch on band.
- Keep WCAG AA contrast (see `/ru/design/`), visible focus, tap targets ≥ 44px, respect reduced motion.
- Wrong answers: calm hint, never shaming.

## Deploy
- Releases: run the `Release` workflow (patch/minor/major). Do not edit the version in `package.json` by hand.
- GitHub Actions `deploy.yml` computes SITE/BASE: `/` for `<owner>.github.io` repos, otherwise `/<repo>`.
- Always use the `base` helper from `src/i18n/ui.ts` for internal links.

## Open items
- Confirm "Tako" = TAMO; verify external links by hand.
