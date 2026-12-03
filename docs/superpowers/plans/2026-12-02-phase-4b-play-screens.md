# Phase 4b: Play Screens Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this
> plan task-by-task, inline, with Slav in the loop. Steps use checkbox (`- [ ]`) syntax for
> tracking. Subagent-driven execution is not used: every file is explained to Slav before the next
> one is written.

**Goal:** a player can play a whole round in the Night explorer look: the photo and question, a
hint, a result panel after every answer that says where the stars came from, and a round summary
with the score, ten squares, the level and every answer to look back on.

**Architecture:** the backend adds where an answer's tokens came from (`firstTime`, `baseTokens`,
`streakBonus`) to the answer response and the round summary, worked out by one pure function in
`scoring.js`, and a 96px `thumbnailUrl` to each summary question. The frontend adds two pages on
4a's pieces: `Play` reads `GET /rounds/current` through `useApi`, and `RoundSummary` reads
`GET /rounds/:id`. The play screen keeps no copy of the question: the result panel shows while the
question it answered is still the one on screen, and Next simply reads the round again.

**Tech stack:** React 19, React Router 7, Vite 8, Tailwind CSS v4.3, lucide-react 1.79.0. No new
packages. Backend: Express 5, Drizzle on `neon-http`, Cloudinary's URL builder, Vitest + Supertest.

**Spec:** `docs/superpowers/specs/2026-11-23-visual-direction-design.md` (the question screen, after
an answer, the end of a round) and `docs/superpowers/specs/2026-11-17-core-game-design.md` (the
rules and the API). Previews: `docs/superpowers/previews/2-question-layout.html` (option 2),
`3-answer-result.html` (option B), `4-round-summary.html` (option C).

---

## Decisions

The first three were Slav's answers on 2026-12-02. The rows marked **new** go further; Slav approved
all eleven on 2026-12-02.

| Decision | Choice | Why |
| --- | --- | --- |
| Where the token split comes from | The backend: `tokenParts()` in `scoring.js`, which `tokensFor()` is built from. The answer response adds `firstTime`, `baseTokens` and `streakBonus`; each summary question adds `firstTime` and `streakBonus` | The spec says the panel never works out tokens itself. The 10 / 5 / +5 rule stays in one file |
| Summary thumbnails | `questionThumbnailUrl(cloudinaryId)` in `config/cloudinary.js`, a 96px square; each summary question carries `thumbnailUrl` | Measured 2026-12-02 on Big Ben: 285 KB for the full photo, 1.5 KB for the square. Ten full photos would be about 2.8 MB on a phone |
| The Level up! badge | The page that ends a round hands the summary the stars after it, in the router's state: the play screen from the last answer, home from its account on Give up. With no state, no badge | The server doesn't keep the stars before a round. The browser keeps the state with its history entry, so a reload keeps the badge; the address opened fresh doesn't |
| **New:** the result panel is derived | The last answer is kept with the position it answered. The panel shows while that position is on screen. Next reads `GET /rounds/current` again, and the panel goes when the next question arrives | No effect clears it and no state copies the question. Until the next question loads, the panel stays with Next disabled, so a stale answer button can never be pressed |
| **New:** a second tap is dropped in the browser | A ref marks a request in flight; a tap while it's set does nothing | Two taps in one frame both run before `busy` disables the buttons. The server would answer the second with 409, and re-reading the round after it would open the next question and hide the first answer's result. With the ref, a 409 only ever means another tab, where re-reading is right |
| **New:** "It's Big Ben." on every right answer | The headline's second line names the right answer for a hint and a repeat too | The spec's table shortens those two rows to "✓ Correct!"; preview 3 shows the name, and it costs nothing |
| **New:** "▲ 4 in a row" from 2 | The streak label shows from the second right answer in a row | "▲ 1 in a row" says nothing. The `+5 streak` label still starts at the third, from the response |
| **New:** leaving the play screen | A home button in the header, labelled "Home. Your round is saved". Give up stays on home | The round is saved at every answer, so leaving costs nothing. Giving up from mid-question would need its own confirmation on a screen with no room |
| **New:** no round, no play screen | `/play` with no round in play (`404`) goes to home, which offers Play. A summary that isn't the player's, or isn't a number, shows the not-found page | A finished round in another tab, or a typed address, lands somewhere useful |
| **New:** questions a given-up round never reached | A grey square, "not answered" in the key only when present, and in the review the question's text with "Not answered", without the country | The API leaves their right answer out because they come back as unseen; the country would give half of it away |
| **New:** the photo's alt text | "The place in the question" | Naming the landmark would give the answer to anyone reading the alt text |
| **New:** `LevelBar` from home | Home's progress bar moves into `components/LevelBar.jsx`; `levelProgress` adds `level` | The summary shows the same bar. 4a's plan kept `levels.js` for this |
| **New:** the hint button says its cost | "Hint · halves the stars" | The scoring is taught as the player plays, as the result panel does |
| **New:** the repeat is forced for the browser check | A script gives the check account an earlier finished round in which the current question was right | A real repeat needs 37 questions answered right first. The script writes only the check account's rows, which Task 7 deletes |

Carried from 4a, still open for phase 5: helmet's default Content Security Policy allows images
only from the app, so in production `img-src` needs `res.cloudinary.com`. Vite's development server
doesn't send helmet's headers, so this phase shows the photos without proving anything about it.

Confidence: high on the backend tasks, which extend tested code. Medium on two frontend details:
the photo shrinking on a short screen (a `h-dvh` flex column, checked by measuring in Task 5), and
the gradient stop `to-30%` (Task 5 checks the built CSS; the fallback is an inline
`linear-gradient`).

Estimate: 3–4 sessions, as the phase table gives it.

## How every task runs

1. Write one file
2. **Explain it to Slav** (the points are listed in each task): what each function or component
   does, what goes in and comes out, where it's used, a walk-through with real data, and an analogy
   where it helps. Wait until Slav is ready before the next file. In a task with several files,
   every "Write" step ends with **Explain and wait**, so the step list itself enforces this; the
   task's last "Explain" step covers only how its files fit together
3. After the last step of a task, add that task's explanation to `docs/learning/06-play-screens.md`
   (Task 8 lists the sections)
4. **Commit only after asking Slav and getting a clear yes.** Every commit step below means: show
   the files, propose the message, ask, wait. Push is a separate question

Code style: backend single quotes, 4-space indents; frontend double quotes, 2-space indents,
trailing commas. Comments: one plain line above each component and exported function, and a "why"
only when the code can't show it.

Before writing a frontend file, read the backend line it leans on (the handover's rule from 4a):
the answer response in `lib/rounds.js` for `ResultPanel`, `roundSummary` for the summary pieces.

The browser checks use the Playwright browser tools, with both servers running:

- Backend: `cd backend && npm run dev` (port 5600)
- Frontend: `cd frontend && npm run dev` (port 5173)

Stop both by process ID afterwards (`Resources/Gotchas.md`: stopping the background task can leave
nodemon holding port 5600). Playwright saves screenshots only inside the project, into the ignored
`.playwright-mcp/`; copy them to the session's scratchpad before showing them (`Resources/Gotchas.md`).

Local `curl` checks send a browser user agent (`api.md`): one plain `curl` makes Arcjet refuse
every local request, the browser's included, for about a minute.

## File map

| File | Responsibility |
| --- | --- |
| `backend/src/lib/scoring.js` | `tokenParts()`; `tokensFor()` built from it |
| `backend/src/lib/rounds.js` | The token split in the answer response and the summary; `thumbnailUrl` in the summary |
| `backend/src/config/cloudinary.js` | `questionThumbnailUrl(publicId)` |
| `backend/tests/scoring.test.js`, `rounds.test.js`, `cloudinary.test.js` | Added tests |
| `frontend/src/lib/levels.js` | `levelProgress` adds `level` |
| `frontend/src/lib/outcomes.js` | `outcomeOf(question)`: right, hint, wrong or unanswered |
| `frontend/src/components/LevelBar.jsx` | The bar to the next level and the stars still needed |
| `frontend/src/components/PlayHeader.jsx` | Home, the position, the stars and the streak, over the photo |
| `frontend/src/components/QuestionPanel.jsx` | The question, the hint, the three answers and the hint button |
| `frontend/src/components/ResultPanel.jsx` | What an answer earned, and Next |
| `frontend/src/components/RoundSquares.jsx` | Ten squares and their key |
| `frontend/src/components/ReviewList.jsx` | Every question of the round, with its reason |
| `frontend/src/pages/Play.jsx` | The play screen |
| `frontend/src/pages/RoundSummary.jsx` | The end of a round |
| `frontend/src/pages/Home.jsx` | Uses `LevelBar`; Give up hands its stars to the summary |
| `frontend/src/App.jsx` | The `/play` and `/rounds/:id` routes |
| `docs/learning/06-play-screens.md` | The learning note |
| `.claude/rules/api.md`, `frontend.md`, the core game spec | Updated for the new fields and files |

---

### Task 1: Where an answer's tokens came from

**Files:**

- Modify: `backend/src/lib/scoring.js`
- Modify: `backend/src/lib/rounds.js`
- Test: `backend/tests/scoring.test.js`, `backend/tests/rounds.test.js`

- [ ] **Step 1: Write the failing tests, then explain and wait**

In `tests/scoring.test.js`, change the import to:

```js
import { levelFor, nextStreak, streakOf, tokenParts, tokensFor } from '../src/lib/scoring.js';
```

and add after the `describe('scoring', ...)` block:

```js
describe('tokenParts', () => {
    it('splits the tokens into the base and the streak bonus', () => {
        expect(tokenParts({ ...right, streak: 1 })).toEqual({ baseTokens: 10, streakBonus: 0 });
        expect(tokenParts({ ...right, streak: 3 })).toEqual({ baseTokens: 10, streakBonus: 5 });
        expect(tokenParts({ ...right, hintUsed: true, streak: 3 })).toEqual({ baseTokens: 5, streakBonus: 5 });
        expect(tokenParts({ ...right, firstTime: false, streak: 5 })).toEqual({ baseTokens: 0, streakBonus: 0 });
        expect(tokenParts({ ...wrong, streak: 0 })).toEqual({ baseTokens: 0, streakBonus: 0 });
    });
});
```

In `tests/rounds.test.js`, inside `describe('answering', ...)`, add after the
`'gives 5 for a right answer with the hint'` test:

```js
    it('says where each answer\'s tokens came from', async () => {
        const player = await newPlayer();
        await player.agent.post(ROUNDS);
        await answer(player);
        await answer(player);
        await player.agent.post(HINT);
        const third = await answer(player);
        expect(third.body.data).toMatchObject({
            correct: true, firstTime: true, baseTokens: 5, streakBonus: 5, tokensEarned: 10, streak: 3,
        });

        const wrong = await answer(player, false);
        expect(wrong.body.data).toMatchObject({ correct: false, firstTime: false, baseTokens: 0, streakBonus: 0 });
    });
```

In the `'puts unseen questions in the next round and pays nothing for repeats'` test, add after
the `expect(res.body.data.tokensEarned > 0)...` line:

```js
            expect(res.body.data.firstTime).toBe(!seen.has(rq.questionId));
```

Inside `describe('a round\'s results', ...)`, add after the first test:

```js
    it('says where each question\'s tokens came from', async () => {
        const player = await newPlayer();
        await player.agent.post(ROUNDS);
        await answer(player);
        await answer(player);
        await player.agent.post(HINT);
        await answer(player);
        await answer(player, false);
        const { questions: played } = (await player.agent.post(ABANDON)).body.data;

        expect(played.slice(0, 4)).toMatchObject([
            { correct: true, firstTime: true, hintUsed: false, streakBonus: 0, tokensEarned: 10 },
            { correct: true, firstTime: true, hintUsed: false, streakBonus: 0, tokensEarned: 10 },
            { correct: true, firstTime: true, hintUsed: true, streakBonus: 5, tokensEarned: 10 },
            { correct: false, firstTime: false, streakBonus: 0, tokensEarned: 0 },
        ]);
        // Opened, never answered: the round was given up on it
        expect(played[4]).toMatchObject({ correct: null, firstTime: false, streakBonus: 0 });
    });
```

- [ ] **Step 2: Run them to see them fail**

Run, from `backend/`: `npx vitest run tests/scoring.test.js tests/rounds.test.js`

Expected: the new scoring test fails (no `tokenParts` yet), and the two new rounds tests and the
repeats test fail, each on a missing field. Every other test passes. If any other test fails, stop
and show Slav.

- [ ] **Step 3: Add `tokenParts`, then explain and wait**

In `src/lib/scoring.js`, replace `tokensFor` with:

```js
// Where one answer's tokens come from: the base for a right answer and the streak bonus
export function tokenParts({ correct, firstTime, hintUsed, streak }) {
    // A repeat earns nothing, bonus included, so replaying known questions can't farm tokens
    if (!correct || !firstTime) return { baseTokens: 0, streakBonus: 0 };
    return {
        baseTokens: hintUsed ? HINT_TOKENS : FIRST_TIME_TOKENS,
        streakBonus: streak >= STREAK_FROM ? STREAK_BONUS : 0,
    };
}

// The tokens one answer earns, `streak` being the streak including this answer
export function tokensFor(answer) {
    const { baseTokens, streakBonus } = tokenParts(answer);
    return baseTokens + streakBonus;
}
```

Run: `npx vitest run tests/scoring.test.js`. Expected: all pass, the old `tokensFor` tests
included, so nothing about the scoring changed.

- [ ] **Step 4: Send the split, then explain and wait**

In `src/lib/rounds.js`, change the scoring import to:

```js
import { nextStreak, streakOf, tokenParts, tokensFor } from './scoring.js';
```

In `answerQuestion`, replace this line:

```js
    const tokens = tokensFor({ correct, firstTime, hintUsed: rq.hintUsed, streak });
```

with:

```js
    const facts = { correct, firstTime, hintUsed: rq.hintUsed, streak };
    const tokens = tokensFor(facts);
    const { baseTokens, streakBonus } = tokenParts(facts);
```

and replace the `result` object with:

```js
    const result = {
        correct,
        correctChoice: rq.answerOrder.indexOf(question.correctAnswer) + 1,
        tokensEarned: tokens,
        firstTime,
        baseTokens,
        streakBonus,
        streak,
        starTokens: added.starTokens,
    };
```

In `roundSummary`, replace the `questions: rows.map(...)` entry with:

```js
        questions: rows.map(({ rq, question, country }, index) => {
            // A right answer earns tokens only the first time, so its tokens mark it
            const firstTime = rq.correct === true && rq.tokensAwarded > 0;
            // The streak this answer reached, counted as the answer route counted it
            const streak = streakOf(rows.slice(0, index + 1).map((row) => row.rq));
            return {
                position: rq.position,
                imageUrl: question.imageUrl,
                text: question.question,
                country,
                // Only for answered questions: the others come back as unseen in later rounds
                correctAnswer: rq.answeredAt ? question[`answer${question.correctAnswer}`] : null,
                chosenAnswer: rq.chosenAnswer ? question[`answer${rq.chosenAnswer}`] : null,
                correct: rq.correct,
                hintUsed: rq.hintUsed,
                tokensEarned: rq.tokensAwarded,
                firstTime,
                streakBonus: tokenParts({ correct: rq.correct, firstTime, hintUsed: rq.hintUsed, streak }).streakBonus,
            };
        }),
```

- [ ] **Step 5: Run the files, then everything**

Run: `npx vitest run tests/scoring.test.js tests/rounds.test.js`, then `npm test`, then
`npm run lint`

Expected: all pass, 153 tests (150 + 1 scoring + 2 rounds). Lint clean.

- [ ] **Step 6: Explain to Slav**

Why the split lives in `scoring.js` (one rule, one file; the browser only displays it); how
`tokensFor` became a sum of `tokenParts`, and why the old scoring tests passing at Step 3 proves the
refactor changed nothing. Why the summary can't read `firstTime` from a column (it isn't stored)
and why "tokens above 0" marks it: a first right answer always earns at least 5. The streak worked
out again from the rows, with `streakOf` over the rows so far. Walk-through: right, right, hint and
right (`baseTokens: 5, streakBonus: 5`), wrong.

- [ ] **Step 7: Commit (ask Slav first)**

```bash
git add backend/src/lib/scoring.js backend/src/lib/rounds.js backend/tests/scoring.test.js backend/tests/rounds.test.js
git commit -m "feat: say where an answer's tokens came from"
```

---

### Task 2: A thumbnail for each question in the summary

**Files:**

- Modify: `backend/src/config/cloudinary.js`
- Modify: `backend/src/lib/rounds.js`
- Test: `backend/tests/cloudinary.test.js`, `backend/tests/rounds.test.js`

- [ ] **Step 1: Write the failing tests, then explain and wait**

In `tests/cloudinary.test.js`, change the import to:

```js
import { questionImageFolder, questionImageUrl, questionThumbnailUrl } from '../src/config/cloudinary.js';
```

and add inside the `describe`, after the last test:

```js
    it('builds a 96px square for lists, cropped to fill', () => {
        expect(questionThumbnailUrl('world-quiz/test/questions/brazil-q1')).toMatch(
            /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/c_fill,f_auto,h_96,q_auto,w_96\/v1\/world-quiz\/test\/questions\/brazil-q1$/,
        );
    });
```

In `tests/rounds.test.js`, at the end of the `'says where each question\'s tokens came from'` test
(Task 1), add:

```js
        // The test questions' Cloudinary name is CLOUDINARY_ID. With no folder in it, the SDK adds
        // no v1 (checked 2026-12-02), unlike the real names
        expect(played[0].thumbnailUrl).toMatch(/\/image\/upload\/c_fill,f_auto,h_96,q_auto,w_96\/rounds-test$/);
```

- [ ] **Step 2: Run them to see them fail**

Run, from `backend/`: `npx vitest run tests/cloudinary.test.js tests/rounds.test.js`

Expected: the new cloudinary test and the extended rounds test fail (no `questionThumbnailUrl`, no
`thumbnailUrl`). Every other test passes.

- [ ] **Step 3: Add `questionThumbnailUrl`, then explain and wait**

In `src/config/cloudinary.js`, add after `questionImageUrl`:

```js
// A 96px square of a question's photo for lists, about 1.5 KB where the full photo is about 285 KB
export function questionThumbnailUrl(publicId) {
    return cloudinary.url(publicId, {
        width: 96,
        height: 96,
        crop: 'fill',
        fetch_format: 'auto',
        quality: 'auto',
        urlAnalytics: false,
    });
}
```

No version is passed: the address then carries `v1`, which Cloudinary serves as the latest. Each
upload gets a new name (`photos.js`), so a replaced photo is never served from an old address.
Probed 2026-12-02: the `v1` square of `united-kingdom-q1` answered 200, 1,460 bytes, WebP.

- [ ] **Step 4: Add it to the summary, then explain and wait**

In `src/lib/rounds.js`, add the import after the `db` import:

```js
import { questionThumbnailUrl } from '../config/cloudinary.js';
```

and in `roundSummary`'s returned question, add after `imageUrl: question.imageUrl,`:

```js
                thumbnailUrl: questionThumbnailUrl(question.cloudinaryId),
```

- [ ] **Step 5: Run the files, then everything**

Run: `npx vitest run tests/cloudinary.test.js tests/rounds.test.js`, then `npm test`, then
`npm run lint`

Expected: all pass, 154 tests. Lint clean.

- [ ] **Step 6: Explain to Slav**

What a Cloudinary transformation is (the size is part of the address, and Cloudinary makes and
caches each size the first time it's asked for); why the address is built from `cloudinaryId` and
not by editing `imageUrl`; why 96px for a 44px square (phones have two or three device pixels to a
CSS pixel). The measured sizes. Why building an address isn't "calling Cloudinary" (`backend.md`'s
rule is about `photos.js` uploading and deleting).

- [ ] **Step 7: Commit (ask Slav first)**

```bash
git add backend/src/config/cloudinary.js backend/src/lib/rounds.js backend/tests/cloudinary.test.js backend/tests/rounds.test.js
git commit -m "feat: give each question in a round's results a thumbnail"
```

---

### Task 3: The level bar, shared

**Files:**

- Modify: `frontend/src/lib/levels.js`
- Create: `frontend/src/components/LevelBar.jsx`
- Modify: `frontend/src/pages/Home.jsx`

- [ ] **Step 1: Add the level to `levelProgress`, then explain and wait**

Replace `src/lib/levels.js` with:

```js
// The same rule as the backend's scoring.js: every 100 stars is a level
const STARS_PER_LEVEL = 100;

// A player's level, the stars still needed for the next, and the share of this level done, 0 to 100
export function levelProgress(starTokens) {
  const into = starTokens % STARS_PER_LEVEL;
  return {
    level: Math.floor(starTokens / STARS_PER_LEVEL) + 1,
    needed: STARS_PER_LEVEL - into,
    percent: (into / STARS_PER_LEVEL) * 100,
  };
}
```

- [ ] **Step 2: Write `components/LevelBar.jsx`, then explain and wait**

```jsx
import { levelProgress } from "../lib/levels.js";

// The bar to the next level and the stars still needed, for a number of stars
function LevelBar({ starTokens }) {
  const { level, needed, percent } = levelProgress(starTokens);

  return (
    <>
      <div
        role="progressbar"
        aria-label={`Progress to level ${level + 1}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="mt-4 h-2 overflow-hidden rounded-full bg-white/10"
      >
        <div className="h-full rounded-full bg-teal" style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-2 text-sm text-muted">
        {needed} stars to level {level + 1}
      </p>
    </>
  );
}

export default LevelBar;
```

- [ ] **Step 3: Use it on home, then explain and wait**

In `src/pages/Home.jsx`, replace the import `import { levelProgress } from "../lib/levels.js";`
with:

```jsx
import LevelBar from "../components/LevelBar.jsx";
```

(keep the imports in the file's order: components before hooks), delete the line
`const { needed, percent } = levelProgress(account.starTokens);`, and replace the progress bar
`<div role="progressbar" ...>...</div>` and the `<p>` after it ("{needed} stars to level ...")
with:

```jsx
          <LevelBar starTokens={account.starTokens} />
```

- [ ] **Step 4: Build, lint and look**

Run, from `frontend/`: `npm run build`, then `npm run lint`

Expected: both clean.

Start both servers. Sign up a check account in the Playwright browser at 360 × 640: name
`Check<stamp>`, email `wq-check-<stamp>@outlook.com`, password `live-check-password`. Home must
look as it did in 4a: `0` stars, `Level 1`, an empty bar, "100 stars to level 2". Evaluate
`document.querySelector('[role=progressbar]').getAttribute('aria-label')`: "Progress to level 2".

The account is used through Task 6 and deleted in Task 7.

- [ ] **Step 5: Explain to Slav**

Why a component now and not in 4a (the second user arrived; before that it would have been a guess
at what the summary needs). Fragments (`<>...</>`): two elements with no wrapper. Why the bar works
the level out from the stars instead of taking it as a prop: one input, so the label and the bar
can't disagree. Walk-through: 140 stars, level 2, "60 stars to level 3", 40%.

- [ ] **Step 6: Commit (ask Slav first)**

```bash
git add frontend/src/lib/levels.js frontend/src/components/LevelBar.jsx frontend/src/pages/Home.jsx
git commit -m "refactor: move the level bar into its own component"
```

---

### Task 4: The play screen's pieces

**Files:**

- Create: `frontend/src/components/PlayHeader.jsx`
- Create: `frontend/src/components/QuestionPanel.jsx`
- Create: `frontend/src/components/ResultPanel.jsx`

- [ ] **Step 1: Write `components/PlayHeader.jsx`, then explain and wait**

```jsx
import { Link } from "react-router-dom";
import { House, Star } from "lucide-react";

const twoDigits = (number) => String(number).padStart(2, "0");

// The line over the photo: home, the question's position, the player's stars and the streak
function PlayHeader({ position, total, starTokens, streak }) {
  return (
    <header className="absolute inset-x-4 top-3.5 z-10 flex items-center justify-between font-display text-sm font-bold">
      <div className="flex items-center gap-3">
        <Link
          to="/"
          aria-label="Home. Your round is saved"
          className="grid size-9 place-items-center rounded-full bg-bg/60 text-ink hover:bg-bg/80"
        >
          <House className="size-4" aria-hidden="true" />
        </Link>
        <p>
          <span className="sr-only">Question </span>
          {twoDigits(position)} / {twoDigits(total)}
        </p>
      </div>
      <p className="flex items-center gap-3">
        <span className="flex items-center gap-1 text-teal">
          <Star className="size-4 fill-teal" aria-hidden="true" />
          {starTokens}
          <span className="sr-only"> stars</span>
        </span>
        <span className="text-gold">
          <span aria-hidden="true">▲ </span>
          {streak}
          <span className="sr-only"> in a row</span>
        </span>
      </p>
    </header>
  );
}

export default PlayHeader;
```

- [ ] **Step 2: Write `components/QuestionPanel.jsx`, then explain and wait**

```jsx
import { Lightbulb } from "lucide-react";
import Button from "./Button.jsx";

// The question, its hint once asked for, and the three answers. `onAnswer` gets the button's
// number, 1 to 3, counted from the top as shown
function QuestionPanel({ text, answers, hint, busy, onAnswer, onHint }) {
  return (
    <>
      <h1 className="font-display text-[22px] leading-tight font-bold">{text}</h1>

      {hint && (
        <p className="rounded-r-xl border-l-3 border-teal bg-teal/8 px-3 py-2 text-[13px] leading-snug">
          <span className="font-semibold text-teal">Hint · </span>
          {hint}
        </p>
      )}

      <div className="flex flex-col gap-2.5">
        {answers.map((answer, index) => (
          <button
            key={index}
            type="button"
            disabled={busy}
            onClick={() => onAnswer(index + 1)}
            className="min-h-12 rounded-xl border border-white/14 bg-white/6 px-3.5 py-3 text-left text-[15px] font-semibold transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-55"
          >
            {answer}
          </button>
        ))}
      </div>

      {!hint && (
        <Button look="quiet" onClick={onHint} disabled={busy} className="mt-auto">
          <Lightbulb className="size-4" aria-hidden="true" />
          Hint · halves the stars
        </Button>
      )}
    </>
  );
}

export default QuestionPanel;
```

- [ ] **Step 3: Write `components/ResultPanel.jsx`, then explain and wait**

Read `answerQuestion`'s `result` in `backend/src/lib/rounds.js` first: every figure below is one of
its fields.

```jsx
import { ArrowRight } from "lucide-react";
import Button from "./Button.jsx";

// The labels under the headline. Every figure is a field of the answer response
function labelsFor(result) {
  if (!result.correct) return ["+0", "Streak reset"];
  const labels = result.firstTime
    ? [`+${result.baseTokens} ${result.hintUsed ? "with hint" : "first time"}`]
    : ["Seen before · no tokens"];
  if (result.streakBonus > 0) labels.push(`+${result.streakBonus} streak`);
  if (result.streak >= 2) labels.push(`▲ ${result.streak} in a row`);
  return labels;
}

// What an answer earned: right or wrong, the right answer by name, where the stars came from, and Next
function ResultPanel({ result, answers, busy, onNext }) {
  return (
    <>
      <div
        role="status"
        className={`flex flex-col gap-1.5 rounded-2xl border p-3.5 ${result.correct ? "border-teal bg-teal/12" : "border-coral bg-coral/12"}`}
      >
        <p className={`font-display text-[26px] font-bold ${result.correct ? "text-teal" : "text-coral"}`}>
          {result.correct ? "✓ Correct!" : "✕ Not this time"}
        </p>
        <p>
          {!result.correct && `You picked ${answers[result.choice - 1]}. `}
          It's <strong>{answers[result.correctChoice - 1]}</strong>.
        </p>
        <ul className="mt-1 flex flex-wrap gap-1.5">
          {labelsFor(result).map((label) => (
            <li key={label} className="rounded-full bg-white/8 px-2.5 py-1 text-[13px] font-semibold whitespace-nowrap">
              {label}
            </li>
          ))}
        </ul>
      </div>

      {/* Focus moves here, because the button that was pressed has gone */}
      <Button onClick={onNext} disabled={busy} autoFocus className="mt-auto font-display text-base">
        {result.summary ? "See your results" : "Next question"}
        <ArrowRight className="size-4" aria-hidden="true" />
      </Button>
    </>
  );
}

export default ResultPanel;
```

`result` is the answer response plus three things the play screen adds (Task 5): `position`,
`choice` and `hintUsed`.

- [ ] **Step 4: Lint**

Run, from `frontend/`: `npm run lint`

Expected: clean. Nothing imports the three files yet; Task 5 does, and its build checks the classes.

- [ ] **Step 5: Explain to Slav**

How the three pieces divide the screen: the header sits over the photo, and the sheet shows either
`QuestionPanel` or `ResultPanel`, never both (the spec's reason: keeping the answers pushed Next off
a 640px screen). `onAnswer(index + 1)`: the button's number, which the server maps through the
round's shuffle, so the browser never knows which answer is right. `labelsFor` against preview 3:
Big Ben, question 4, streak 3 going in, gives `+10 first time`, `+5 streak`, `▲ 4 in a row`; with
the hint, `+5 with hint`. `role="status"` (a screen reader reads the result without moving there)
and `autoFocus` (the keyboard user lands on Next). The `sr-only` words in the header.

- [ ] **Step 6: Commit (ask Slav first)**

```bash
git add frontend/src/components/PlayHeader.jsx frontend/src/components/QuestionPanel.jsx frontend/src/components/ResultPanel.jsx
git commit -m "feat: add the play screen's header, question and result panels"
```

---

### Task 5: The play screen

**Files:**

- Create: `frontend/src/pages/Play.jsx`
- Modify: `frontend/src/App.jsx`

- [ ] **Step 1: Write `pages/Play.jsx`, then explain and wait**

```jsx
import { useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import Button from "../components/Button.jsx";
import PlayHeader from "../components/PlayHeader.jsx";
import QuestionPanel from "../components/QuestionPanel.jsx";
import ResultPanel from "../components/ResultPanel.jsx";
import Screen from "../components/Screen.jsx";
import { useApi } from "../hooks/useApi.js";
import { api } from "../lib/api.js";

// The round in play: the photo, the question, and after each answer what it earned
function Play({ account }) {
  const navigate = useNavigate();
  const current = useApi("/rounds/current");
  // The last answer, with the position it answered
  const [answered, setAnswered] = useState(null);
  // A hint asked for here, before a reload would bring it with the question
  const [asked, setAsked] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const inFlight = useRef(false);

  // No round in play: finished in another tab, or the address typed in. Home offers Play
  if (current.error?.status === 404) return <Navigate to="/" replace />;

  if (!current.payload) {
    return (
      <Screen className="justify-center text-center">
        {current.error ? (
          <>
            <p role="alert" className="text-sm text-muted">
              {current.error.message}
            </p>
            <Button look="quiet" onClick={current.retry} className="mx-auto mt-3">
              Try again
            </Button>
          </>
        ) : (
          <p className="text-sm text-muted">Loading the question…</p>
        )}
      </Screen>
    );
  }

  const round = current.payload.data;
  // The result shows while the question it answered is still the one on screen
  const result = answered?.position === round.position ? answered : null;
  const hint = round.question.hint ?? (asked?.position === round.position ? asked.text : null);
  const waiting = busy || current.loading;

  // Runs one request at a time. Two taps in one frame both arrive before `busy` disables the
  // buttons, so the second is dropped here rather than sent
  async function run(request) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setMessage(null);
    try {
      await request();
    } catch (error) {
      setMessage(error.message);
      // The round moved on elsewhere, in another tab or by giving up: read where it is now
      if (error.status === 404 || error.status === 409) current.retry();
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  const answer = (choice) =>
    run(async () => {
      const { data } = await api("/rounds/current/answer", { method: "POST", body: { choice } });
      setAnswered({ ...data, position: round.position, choice, hintUsed: hint !== null });
    });

  const askHint = () =>
    run(async () => {
      const { data } = await api("/rounds/current/hint", { method: "POST" });
      setAsked({ position: round.position, text: data.hint });
    });

  function next() {
    setMessage(null);
    if (result.summary) {
      navigate(`/rounds/${result.summary.roundId}`, { state: { starTokens: result.starTokens } });
    } else {
      current.retry();
    }
  }

  return (
    <main className="mx-auto flex h-dvh w-full max-w-120 flex-col">
      {/* Shrinks on a short screen, so the sheet keeps its content */}
      <div className="relative min-h-36 shrink grow-0 basis-[290px] overflow-hidden">
        <img src={round.question.imageUrl} alt="The place in the question" className="size-full object-cover" />
        <div className="absolute inset-0 bg-linear-to-b from-bg/80 to-transparent to-30%" aria-hidden="true" />
        <PlayHeader
          position={round.position}
          total={round.total}
          starTokens={answered?.starTokens ?? account.starTokens}
          streak={result ? result.streak : round.streak}
        />
      </div>

      <section className="relative -mt-7 flex shrink-0 grow flex-col gap-3 rounded-t-3xl bg-surface px-4 pt-5 pb-4 shadow-[0_-8px_24px_rgba(0,0,0,.4)]">
        {(message || current.error) && (
          <p role="alert" className="rounded-xl border border-coral/40 bg-coral/10 px-4 py-3 text-sm text-coral">
            {message ?? current.error.message}
          </p>
        )}

        {result ? (
          <ResultPanel result={result} answers={round.question.answers} busy={waiting} onNext={next} />
        ) : (
          <QuestionPanel
            text={round.question.text}
            answers={round.question.answers}
            hint={hint}
            busy={waiting}
            onAnswer={answer}
            onHint={askHint}
          />
        )}
      </section>
    </main>
  );
}

export default Play;
```

- [ ] **Step 2: Add the route, then explain and wait**

In `src/App.jsx`, add the import after the `Login` import:

```jsx
import Play from "./pages/Play.jsx";
```

and inside the `RequireRole` route, after the `/` route:

```jsx
        <Route path="/play" element={<Play account={account} />} />
```

- [ ] **Step 3: Build, lint, and check the classes exist**

Run, from `frontend/`: `npm run build`, `npm run lint`, then:

```bash
grep -ohF -e 'to-30%' -e 'basis-\[290px\]' -e 'border-l-3' -e 'bg-teal\/8' -e 'max-w-120' dist/assets/*.css | sort -u
```

Expected: build and lint clean, and the grep lists all five (the CSS escapes `%`, `[`, `]` and `/`
with a backslash; if one is missing, search for its first word to see how it was written). If
`to-30%` is missing, replace the gradient `<div>`'s classes with
`style={{ background: "linear-gradient(rgb(11 20 36 / 0.8), transparent 30%)" }}` and say so.

- [ ] **Step 4: Check it in the browser**

The check needs the right button, which the API never gives before an answer. This prints it for
the check account's question on screen. Run from `backend/` whenever a step says "right":

```bash
node --input-type=module -e "
const { and, asc, eq, isNull, like } = await import('drizzle-orm');
const { db } = await import('./src/db/index.js');
const { users, rounds, roundQuestions, questions } = await import('./src/db/schema/index.js');
const [row] = await db
    .select({ position: roundQuestions.position, order: roundQuestions.answerOrder, right: questions.correctAnswer })
    .from(roundQuestions)
    .innerJoin(rounds, eq(rounds.roundId, roundQuestions.roundId))
    .innerJoin(users, eq(users.userId, rounds.userId))
    .innerJoin(questions, eq(questions.questionId, roundQuestions.questionId))
    .where(and(like(users.email, 'wq-check-%'), eq(rounds.status, 'active'), isNull(roundQuestions.answeredAt)))
    .orderBy(asc(roundQuestions.position))
    .limit(1);
console.log(row ? { position: row.position, rightButton: row.order.indexOf(row.right) + 1 } : 'no round in play');
"
```

Both servers running, the Playwright browser at 360 × 640, logged in as Task 3's account:

1. Home, then Play: `/play` shows `01 / 10`, `0` stars, `▲ 0`, the photo edge to edge, the question,
   three answers and the hint button. Evaluate
   `[document.querySelector("main img").getBoundingClientRect().height, document.querySelector("main section").getBoundingClientRect().top, document.documentElement.scrollWidth]`:
   `[290, 262, 360]`. Network: `POST /rounds` 201, then `GET /rounds/current` 200 (twice, from
   StrictMode in development; the second changes nothing)
2. Right: a teal panel, "✓ Correct!", "It's <the answer>.", `+10 first time`; the header shows
   `10` and `▲ 1` at the same moment; focus is on Next. Network: the answer's body has
   `firstTime: true, baseTokens: 10, streakBonus: 0`
3. Next: `02 / 10`, a new photo, the panel gone. Right: `+10 first time`, `▲ 2 in a row`
4. Question 3: Hint. The teal-edged hint box appears and the hint button goes; `POST
   /rounds/current/hint` 200. Right: `+5 with hint`, `+5 streak`, `▲ 3 in a row`; `30` stars
5. Question 4: a wrong button. A coral panel, "✕ Not this time", "You picked <it>. It's <the
   answer>.", `+0`, `Streak reset`; `▲ 0`, still `30`
6. Question 5: make it a repeat with this script, from `backend/` (it gives the check account an
   earlier finished round in which this question was right; Task 7's delete removes it):

   ```bash
   node --input-type=module -e "
   const { and, asc, eq, isNull, like } = await import('drizzle-orm');
   const { db } = await import('./src/db/index.js');
   const { users, rounds, roundQuestions } = await import('./src/db/schema/index.js');
   const [row] = await db
       .select({ userId: rounds.userId, questionId: roundQuestions.questionId })
       .from(roundQuestions)
       .innerJoin(rounds, eq(rounds.roundId, roundQuestions.roundId))
       .innerJoin(users, eq(users.userId, rounds.userId))
       .where(and(like(users.email, 'wq-check-%'), eq(rounds.status, 'active'), isNull(roundQuestions.answeredAt)))
       .orderBy(asc(roundQuestions.position))
       .limit(1);
   const now = new Date();
   const [old] = await db.insert(rounds).values({ userId: row.userId, status: 'finished', finishedAt: now }).returning();
   await db.insert(roundQuestions).values({
       roundId: old.roundId, position: 1, questionId: row.questionId, answerOrder: [1, 2, 3],
       shownAt: now, answeredAt: now, chosenAnswer: 1, correct: true, tokensAwarded: 0,
   });
   console.log('question', row.questionId, 'is now a repeat, through round', old.roundId);
   "
   ```

   Then right: `Seen before · no tokens` and nothing else (the streak is 1); still `30`, `▲ 1`
7. Next to question 6, then reload: `06 / 10` again with the same photo, `30` stars
8. The home button: home shows "5 of 10 answered · 30 stars so far". Continue: `06 / 10`
9. Stop the backend and press any answer: the coral box says "Something went wrong. Please try
   again." (Vite's proxy answers 502) and the answers work again. Start the backend; right: `+10
   first time`, `▲ 2 in a row`
10. Next to question 7, then resize to 1280 × 800: the column about 480px wide and centred, the
    photo across the column, the sheet down to the bottom

Screenshot steps 1, 2, 4, 5, 6 and 10 into the scratchpad. Show them to Slav. Leave the round at
question 7 for Task 6.

- [ ] **Step 5: Explain to Slav**

The three states before the round arrives (loading, failed, none) and why a 404 redirects rather
than showing an error. The derived result panel: `answered.position === round.position`, walked
through an answer, Next, and the moment the next question arrives. Why `useRef` and not state for
`inFlight` (it changes without a re-render, and is read in the same click). Why the stars come from
the last answer (`answered?.starTokens`) and fall back to the account. The photo's flex basis: 290px
when there's room, smaller when there isn't, never under `min-h-36`. Walk-through: steps 2 to 6
with the real figures.

- [ ] **Step 6: Commit (ask Slav first)**

```bash
git add frontend/src/pages/Play.jsx frontend/src/App.jsx
git commit -m "feat: add the play screen"
```

---

### Task 6: The end of a round

**Files:**

- Create: `frontend/src/lib/outcomes.js`
- Create: `frontend/src/components/RoundSquares.jsx`
- Create: `frontend/src/components/ReviewList.jsx`
- Create: `frontend/src/pages/RoundSummary.jsx`
- Modify: `frontend/src/App.jsx`
- Modify: `frontend/src/pages/Home.jsx`

Read `roundSummary` in `backend/src/lib/rounds.js` first: each piece below reads its fields.

- [ ] **Step 1: Write `lib/outcomes.js`, then explain and wait**

```js
// How one question in a round went: right, right with the hint, wrong, or never answered
export function outcomeOf({ correct, hintUsed }) {
  if (correct === null) return "unanswered";
  if (!correct) return "wrong";
  return hintUsed ? "hint" : "right";
}
```

- [ ] **Step 2: Write `components/RoundSquares.jsx`, then explain and wait**

```jsx
import { X } from "lucide-react";
import { outcomeOf } from "../lib/outcomes.js";

const SQUARES = {
  right: "bg-teal text-bg",
  hint: "bg-teal text-bg inset-ring-3 inset-ring-gold",
  wrong: "bg-coral text-bg",
  unanswered: "bg-white/10 text-muted",
};
const SWATCHES = {
  right: "bg-teal",
  hint: "bg-teal inset-ring-2 inset-ring-gold",
  wrong: "bg-coral",
  unanswered: "bg-white/10",
};
const NAMES = { right: "right", hint: "with hint", wrong: "wrong", unanswered: "not answered" };

// One square per question, coloured by how it went, and a key. "Not answered" joins the key only
// when a given-up round has some
function RoundSquares({ questions }) {
  const outcomes = questions.map(outcomeOf);
  const key = Object.keys(NAMES).filter((outcome) => outcome !== "unanswered" || outcomes.includes(outcome));

  return (
    <div>
      <ol className="flex gap-1.5">
        {outcomes.map((outcome, index) => (
          <li
            key={index}
            className={`grid h-8 flex-1 place-items-center rounded-lg font-display text-[13px] font-bold ${SQUARES[outcome]}`}
          >
            {outcome === "wrong" ? (
              <X className="size-3.5" strokeWidth={3} aria-hidden="true" />
            ) : (
              <span aria-hidden="true">{index + 1}</span>
            )}
            <span className="sr-only">
              Question {index + 1}: {NAMES[outcome]}
            </span>
          </li>
        ))}
      </ol>
      <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted" aria-hidden="true">
        {key.map((outcome) => (
          <li key={outcome} className="flex items-center gap-1">
            <span className={`inline-block size-2.5 rounded-[3px] ${SWATCHES[outcome]}`} />
            {NAMES[outcome]}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default RoundSquares;
```

- [ ] **Step 3: Write `components/ReviewList.jsx`, then explain and wait**

```jsx
import { X } from "lucide-react";
import { outcomeOf } from "../lib/outcomes.js";

// A row's second line: what was picked if wrong, otherwise the country and why it earned what it did
function reasonFor(question) {
  if (question.correct === null) return "Not answered";
  if (!question.correct) return `You picked ${question.chosenAnswer}`;
  const reasons = [question.country];
  if (!question.firstTime) reasons.push("seen before");
  if (question.hintUsed) reasons.push("with hint");
  if (question.streakBonus > 0) reasons.push("streak bonus");
  return reasons.join(" · ");
}

const POINTS = {
  right: "text-teal",
  hint: "text-teal",
  wrong: "text-coral",
  unanswered: "text-muted",
};

// Every question of the round: its photo, the right answer, and what it earned. An unanswered
// question shows its text instead, as its answer stays secret for later rounds
function ReviewList({ questions }) {
  return (
    <ol className="flex flex-col gap-1.5">
      {questions.map((question) => {
        const outcome = outcomeOf(question);
        return (
          <li key={question.position} className="flex items-center gap-2.5 rounded-xl bg-white/5 p-1.5">
            <img
              src={question.thumbnailUrl}
              alt=""
              width="44"
              height="44"
              loading="lazy"
              className="size-11 flex-none rounded-lg object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{question.correctAnswer ?? question.text}</p>
              <p className="truncate text-xs text-muted">{reasonFor(question)}</p>
            </div>
            <p
              className={`flex w-10 justify-end font-display text-sm font-bold ${POINTS[outcome]}`}
            >
              {outcome === "wrong" && <X className="size-4" strokeWidth={3} aria-hidden="true" />}
              {outcome === "unanswered" && <span aria-hidden="true">–</span>}
              {(outcome === "right" || outcome === "hint") && `+${question.tokensEarned}`}
            </p>
          </li>
        );
      })}
    </ol>
  );
}

export default ReviewList;
```

- [ ] **Step 4: Write `pages/RoundSummary.jsx`, then explain and wait**

```jsx
import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Star } from "lucide-react";
import Button from "../components/Button.jsx";
import LevelBar from "../components/LevelBar.jsx";
import ReviewList from "../components/ReviewList.jsx";
import RoundSquares from "../components/RoundSquares.jsx";
import Screen from "../components/Screen.jsx";
import { useApi } from "../hooks/useApi.js";
import { api } from "../lib/api.js";
import { levelProgress } from "../lib/levels.js";
import NotFound from "./NotFound.jsx";

// An ended round: the score, a square per question, the level, and every answer to look back on
function RoundSummary({ account, refreshAccount }) {
  const { id } = useParams();
  const navigate = useNavigate();
  // The stars just after the round, from the page that ended it. Missing when opened later
  const ended = useLocation().state;
  const summary = useApi(`/rounds/${id}`);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  // The round changed the stars, so they are read again, as Home does
  useEffect(() => {
    refreshAccount();
  }, [refreshAccount]);

  // Another player's round, one still in play, or an id that isn't a number
  if (summary.error?.status === 404 || summary.error?.status === 400) return <NotFound />;

  if (!summary.payload) {
    return (
      <Screen className="justify-center text-center">
        {summary.error ? (
          <>
            <p role="alert" className="text-sm text-muted">
              {summary.error.message}
            </p>
            <Button look="quiet" onClick={summary.retry} className="mx-auto mt-3">
              Try again
            </Button>
          </>
        ) : (
          <p className="text-sm text-muted">Adding up your round…</p>
        )}
      </Screen>
    );
  }

  const round = summary.payload.data;
  const starTokens = ended?.starTokens ?? account.starTokens;
  const { level } = levelProgress(starTokens);
  // The level before the round: the stars after it, less what it earned
  const levelUp = ended ? level > levelProgress(starTokens - round.tokensEarned).level : false;

  async function playAgain() {
    setBusy(true);
    setMessage(null);
    try {
      await api("/rounds", { method: "POST" });
      navigate("/play");
    } catch (error) {
      setMessage(error.message);
      setBusy(false);
    }
  }

  return (
    <Screen className="gap-3">
      <p className="text-xs font-semibold tracking-wider text-muted uppercase">
        {round.status === "finished" ? "Round complete" : "Round given up"}
      </p>
      <div className="flex items-end justify-between">
        <h1 className="font-display text-[52px] leading-none font-bold">
          {round.correctCount}
          <span className="text-[28px] text-muted"> / {round.total}</span>
          <span className="sr-only"> right</span>
        </h1>
        <p className="flex items-center gap-1.5 font-display text-2xl font-bold text-teal">
          +{round.tokensEarned}
          <Star className="size-5 fill-teal" aria-hidden="true" />
          <span className="sr-only">stars</span>
        </p>
      </div>

      <RoundSquares questions={round.questions} />

      <div className="rounded-2xl border border-white/12 bg-white/6 p-3">
        <div className="flex items-center justify-between text-sm font-semibold">
          <p className="flex items-center gap-2">
            Level {level}
            {levelUp && <span className="rounded-full bg-gold px-2.5 py-0.5 text-xs font-bold text-bg">Level up!</span>}
          </p>
          <p className="flex items-center gap-1 text-muted">
            {starTokens}
            <Star className="size-3.5 fill-current" aria-hidden="true" />
            <span className="sr-only">stars</span>
          </p>
        </div>
        <LevelBar starTokens={starTokens} />
      </div>

      {message && (
        <p role="alert" className="rounded-xl border border-coral/40 bg-coral/10 px-4 py-3 text-sm text-coral">
          {message}
        </p>
      )}

      <div className="grid grid-cols-2 gap-2.5">
        <Button look="quiet" onClick={() => navigate("/")}>
          Home
        </Button>
        <Button onClick={playAgain} disabled={busy}>
          Play again
        </Button>
      </div>

      <h2 className="mt-1.5 text-xs font-semibold tracking-wider text-muted uppercase">Your answers</h2>
      <ReviewList questions={round.questions} />
    </Screen>
  );
}

export default RoundSummary;
```

- [ ] **Step 5: Add the route and hand over home's stars, then explain and wait**

In `src/App.jsx`, add the import after the `Play` import:

```jsx
import RoundSummary from "./pages/RoundSummary.jsx";
```

and inside the `RequireRole` route, after the `/play` route:

```jsx
        <Route path="/rounds/:id" element={<RoundSummary account={account} refreshAccount={refreshAccount} />} />
```

In `src/pages/Home.jsx`, in `giveUp`, replace this line:

```jsx
      navigate(`/rounds/${data.roundId}`);
```

with:

```jsx
      navigate(`/rounds/${data.roundId}`, { state: { starTokens: account.starTokens } });
```

- [ ] **Step 6: Build, lint, and check the classes exist**

Run, from `frontend/`: `npm run build`, `npm run lint`, then:

```bash
grep -ohF -e 'inset-ring-3' -e 'inset-ring-gold' -e 'border-white\/12' -e 'bg-white\/5' dist/assets/*.css | sort -u
```

Expected: build and lint clean, and all four listed.

- [ ] **Step 7: Check it in the browser**

Both servers running, the Playwright browser at 360 × 640, the round from Task 5 at question 7.
Use Task 5's right-button script for each "right".

1. Questions 7 to 10, right: question 7 shows `+10 first time`, `+5 streak`, `▲ 3 in a row`. On
   question 10 the button says "See your results"; press it. `/rounds/<id>`: "Round complete",
   `9 / 10`, `+100`, squares 1 and 2 teal, 3 teal with a gold ring, 4 coral with ✕, 5 to 10 teal;
   the key shows right, with hint and wrong. `Level 2` with `Level up!`, `100 ★`, an empty bar,
   "100 stars to level 3". The figures: 10 + 10 + (5 + 5) + 0 + 0 (repeat) + 10 + 15 × 4 = 100
2. Scroll to "Your answers": 10 rows. Row 3 says "<country> · with hint · streak bonus", row 4
   "You picked <it>", row 5 "<country> · seen before" with `+0`, rows 7 to 10 "· streak bonus"
   with `+15`. Network: the ten thumbnails are `c_fill,f_auto,h_96,q_auto,w_96` addresses, each a
   few KB
3. Reload: the same page, `Level up!` still there (the state lives with the history entry)
4. Open the same address in a new tab: no `Level up!`, still `Level 2` and `100 ★`
5. Visit `/play`: sent to `/`, which shows Play
6. Visit `/rounds/abc` and `/rounds/999999`: the not-found page
7. Back to the summary; Play again: `POST /rounds` 201, then `/play` at `01 / 10`
8. The longest hint, 95 characters (question 43): press Hint, then evaluate
   `document.querySelector("main section p").lastChild.textContent = "A harbour where a famous steel arch bridge stands beside one of the world's great opera houses."`
   and then `[document.documentElement.scrollHeight, document.querySelector("main img").getBoundingClientRect().height]`.
   Expected: the first is 640 (nothing below the screen); the photo has shrunk below 290 only if
   it had to. Record both figures
9. The home button, then Give up and Give up: `/rounds/<id>` shows "Round given up", `0 / 10`,
   `+0`, ten grey squares, "not answered" in the key, and rows showing each question's text with
   "Not answered" and no country. `Level 2`, no `Level up!`
10. Resize to 1280 × 800 on step 9's summary: the column about 480px wide, centred

Screenshot steps 1, 2 (scrolled), 8, 9 and 10 into the scratchpad. Show them to Slav.

- [ ] **Step 8: Explain to Slav**

`useParams` (the `:id` in the route), `useLocation().state` (a note carried with the navigation,
not in the address) and why a reload keeps it but a new tab doesn't. The level-up sum: 100 stars
after, 100 earned, level 1 before, level 2 after. `outcomeOf` shared by the squares and the list
(one meaning per colour, decided once). Why the unanswered rows hide the country. Walk-through:
step 1's round, square by square.

- [ ] **Step 9: Commit (ask Slav first)**

```bash
git add frontend/src/lib/outcomes.js frontend/src/components/RoundSquares.jsx frontend/src/components/ReviewList.jsx frontend/src/pages/RoundSummary.jsx frontend/src/App.jsx frontend/src/pages/Home.jsx
git commit -m "feat: add the round summary"
```

---

### Task 7: Remove the check account and stop the servers

- [ ] **Step 1: Stop both servers**

Stop Vite and nodemon by process ID. Check ports 5173 and 5600 are free.

- [ ] **Step 2: Remove the live-check account (ask Slav first)**

**Ask Slav before deleting.** Then, from `backend/`:

```bash
node --input-type=module -e "const { like } = await import('drizzle-orm'); const { db } = await import('./src/db/index.js'); const { users } = await import('./src/db/schema/index.js'); console.log(await db.delete(users).where(like(users.email, 'wq-check-%')).returning({ email: users.email }))"
```

Expected: Task 3's one email. Its score, sessions and rounds go with it (cascade), the repeat
script's round included. Then count, to check the cascade rather than trust it:

```bash
node --input-type=module -e "const { db } = await import('./src/db/index.js'); const { users, scores, rounds, roundQuestions } = await import('./src/db/schema/index.js'); for (const [name, table] of Object.entries({ users, scores, rounds, roundQuestions })) console.log(name, (await db.select().from(table)).length)"
```

Expected: `users 1` (the admin), `scores 0`, `rounds 0`, `roundQuestions 0`.

---

### Task 8: The learning note and the rules

**Files:**

- Create: `docs/learning/06-play-screens.md`
- Modify: `.claude/rules/api.md`
- Modify: `.claude/rules/frontend.md`
- Modify: `docs/superpowers/specs/2026-11-17-core-game-design.md`

- [ ] **Step 1: Finish the learning note**

`docs/learning/06-play-screens.md` has had each task's explanation added as it went. Check it holds
these sections, in this order, and add what's missing:

1. What 4b builds, and how it continues 4a
2. The two API changes: `tokenParts` and the token split, and the thumbnails
3. `LevelBar`: a component made when its second user arrived
4. The play screen's pieces: the header, the question panel, the result panel
5. `Play`: the derived result panel, one request at a time, the shrinking photo
6. The round summary: `useParams`, the router's state and the level-up sum, the squares and the
   review list
7. How it connects: one trace from pressing an answer to the header's stars changing, through
   `QuestionPanel`, `run()`, `api()`, Vite's proxy, `answerQuestion`, `tokenParts`, the database,
   and back through `setAnswered` to `ResultPanel` and `PlayHeader`
8. Five check-yourself questions, answers at the end

Run: `markdownlint-cli2 docs/learning/06-play-screens.md`. Expected: no errors.

- [ ] **Step 2: Update `api.md`**

In the **Play routes** bullet, add: "An answer answers `{ correct, correctChoice, tokensEarned,
firstTime, baseTokens, streakBonus, streak, starTokens }`, and `summary` with the last one. Each
summary question carries `firstTime`, `streakBonus` and a 96px `thumbnailUrl`; the split comes
from `tokenParts` in `scoring.js`, so the frontend never works tokens out."

- [ ] **Step 3: Update `frontend.md`**

In the **Layout** tree, replace the `lib/`, `components/` and `pages/` lines with:

```text
    ├── lib/              api.js (api, ApiError, fieldErrors), roles.js, levels.js, outcomes.js
    ├── hooks/            useApi.js, useAccount.js
    ├── components/       Screen, Button, FormField, AuthCard, GuestOnly, RequireRole, LevelBar,
    │                     PlayHeader, QuestionPanel, ResultPanel, RoundSquares, ReviewList
    └── pages/            Login, SignUp, Home, Play, RoundSummary, NotFound
```

Add to **Styling**: "The play screen leaves `Screen` for its own column, so the photo can run edge
to edge; it is `h-dvh`, and the photo shrinks before the sheet does."

- [ ] **Step 4: Note the API change in the core game spec**

In `docs/superpowers/specs/2026-11-17-core-game-design.md`, add under the API table: "Added
2026-12-02 for the result panel and the round summary: the answer also returns `firstTime`,
`baseTokens` and `streakBonus`, and each summary question `firstTime`, `streakBonus` and
`thumbnailUrl` (`2026-12-02-phase-4b-play-screens.md`)."

- [ ] **Step 5: Lint the changed markdown**

Run: `markdownlint-cli2 .claude/rules/api.md .claude/rules/frontend.md docs/superpowers/specs/2026-11-17-core-game-design.md`

Expected: no errors.

- [ ] **Step 6: Commit (ask Slav first)**

```bash
git add docs/learning/06-play-screens.md .claude/rules/api.md .claude/rules/frontend.md docs/superpowers/specs/2026-11-17-core-game-design.md
git commit -m "docs: add the phase 4b rules and learning note"
```

---

## Done when

- 154 backend tests pass and both packages lint clean; `npm run build` succeeds
- The Task 5 and Task 6 browser checks pass at 360px and 1280px, with screenshots Slav has seen
- A whole round was played in the browser to its summary, with every result label seen once:
  first time, with hint, streak, wrong, seen before
- The check account is removed from `dev`, and the counts show nothing left behind
- `docs/learning/06-play-screens.md` is written, and the rules describe the new fields and files
- Every commit was made on Slav's yes
