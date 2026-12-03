# 06 — The play screens

Phase 4b: the question, the result after each answer, and the round summary, built on 4a's pieces,
and the two API changes they need. Phase 4c builds the admin screens.

## 1. What 4b builds

Phase 4a left a player able to sign up, log in, and see Home: their stars, their level, and a Play
button that started a round and went to `/play`, which didn't exist yet. 4b fills that gap:

```text
Home ──Play──> /play ──last answer──> /rounds/:id ──Play again──> /play
  ▲              │                        ▲   │
  └──⌂ (saved)───┘                        │   └──Home──> /
  └────────────Give up────────────────────┘
```

- **`/play`**: the photo, the question and three answers; after each answer a result panel that
  says what it earned and why
- **`/rounds/:id`**: the score, a square per question, the level (with Level up! when a round
  crosses one), and every answer to look back on

Nearly everything reused 4a: `api()` and `useApi` for the requests, `useAccount` for the stars,
`Button` and `Screen`, the colours' fixed meanings (teal right, coral wrong, gold streak and level),
and `RequireRole` around the routes. 4b added two small API changes (section 2), because the result
panel promised never to work tokens out in the browser.

How it was built: the backend changes first, test first; then each component on its own; then the
two pages; each page checked in a real browser on a phone-sized and a laptop-sized window, with
screenshots. Those checks found two things no lint or build could: a tick drawn as √, and figures
lost on a bright photo. The first also led to two more characters in the plan (✕ and ★) becoming
icons before they were built.

## 2. The API changes

### Where an answer's tokens came from

The result panel's labels split the stars: `+10 first time`, `+5 streak`, `+5 with hint`,
`Seen before · no tokens`. Until now the answer route sent only the total (`tokensEarned: 15`), and
the spec says the panel never works tokens out itself. So the backend now sends the split, and the
rule that makes it lives in one function.

`tokenParts` in `backend/src/lib/scoring.js`:

```js
export function tokenParts({ correct, firstTime, hintUsed, streak }) {
    if (!correct || !firstTime) return { baseTokens: 0, streakBonus: 0 };
    return {
        baseTokens: hintUsed ? HINT_TOKENS : FIRST_TIME_TOKENS,
        streakBonus: streak >= STREAK_FROM ? STREAK_BONUS : 0,
    };
}

export function tokensFor(answer) {
    const { baseTokens, streakBonus } = tokenParts(answer);
    return baseTokens + streakBonus;
}
```

- **Input:** one answer's facts: right or not, first time or not, the hint, and the streak counting
  this answer
- **Output:** the two parts. A wrong answer or a repeat gets `0` and `0`, so a repeat loses the
  streak bonus too, and replaying known questions can't farm stars
- `tokensFor` used to do the whole sum. Now it unpacks the two parts (**destructuring**:
  `const { baseTokens, streakBonus } = ...` takes two named values out of an object) and adds them

Walk-through, the third right answer in a row, with the hint:

1. `tokenParts({ correct: true, firstTime: true, hintUsed: true, streak: 3 })`
2. Right and first time, so the first line lets it through
3. The hint was used: `baseTokens` is 5. The streak is 3, so `streakBonus` is 5
4. `{ baseTokens: 5, streakBonus: 5 }`, which `tokensFor` adds to 10

**Why the old tests mattered.** The seven scoring tests written in phase 2b only ever call
`tokensFor`, and they still passed after the rewrite, the worked example (110) and the best round
(140) included. That proves the change altered *how* the total is worked out, not *what* it comes
to. A change like that is a **refactor**. Like a till that used to print only "Total £15" and now
prints the itemised receipt: same total, and now you can see the lines.

#### In the answer response

`answerQuestion` in `backend/src/lib/rounds.js` gathers the facts once and hands them to both
functions, so the stars saved and the parts sent can't be given different facts:

```js
const facts = { correct, firstTime, hintUsed: rq.hintUsed, streak };
const tokens = tokensFor(facts);
const { baseTokens, streakBonus } = tokenParts(facts);
```

The response gains three fields. `firstTime` was already worked out to decide the stars and was
simply never sent; for a wrong answer it's `false`. The third answer above comes back as:

```js
{ correct: true, correctChoice: 2, tokensEarned: 10, firstTime: true, baseTokens: 5, streakBonus: 5, streak: 3, starTokens: 30 }
```

#### In the round summary

The summary is read later, and `round_questions` never saved `firstTime` or the streak, so
`roundSummary` works both out again from what it did save:

```js
questions: rows.map(({ rq, question, country }, index) => {
    const firstTime = rq.correct === true && rq.tokensAwarded > 0;
    const streak = streakOf(rows.slice(0, index + 1).map((row) => row.rq));
    return { ...the fields as before..., firstTime, streakBonus: tokenParts({ ... }).streakBonus };
}),
```

- **`firstTime` from the stars saved:** a first right answer always earns at least 5, a repeat 0.
  `=== true` keeps an unanswered question (`correct: null`) plainly out
- **The streak, counted again:** `map` passes each row's place as `index` (0 for question 1).
  `rows.slice(0, index + 1)` is every row up to this one, and `streakOf` counts the right answers
  in a row at its end, as the answer route did at the time. `null` counts like a wrong answer, so
  an unanswered question can't claim a bonus
- **`streakBonus`** then comes from the same `tokenParts` that decided the stars at the time

A given-up round, from the test:

| Q | Saved | `firstTime` | Streak | `streakBonus` |
| --- | --- | --- | --- | --- |
| 1 | right, 10 | true | 1 | 0 |
| 2 | right, 10 | true | 2 | 0 |
| 3 | right with the hint, 10 | true | 3 | 5 |
| 4 | wrong, 0 | false | 0 | 0 |
| 5 | opened, never answered | false | 0 | 0 |

How it fits together:

```text
scoring.js  tokenParts()   the one place the 10 / 5 / +5 rule lives
    ├── tokensFor()        adds the parts: the stars saved to the database
    ├── answerQuestion()   sends the parts with each answer: the result panel
    └── roundSummary()     rebuilds the facts from saved rows: the review list
```

If the rules change one day, only `tokenParts` changes, and the panel and the summary follow.

**Tests first.** Four tests were written before the code and run to watch them fail: `tokenParts is
not a function`, and three responses missing the new fields. Every other test passed, so they
failed for the right reason. After the code, 153 passed.

### A thumbnail for each question in the summary

The round summary lists all ten questions with a small photo. The stored address is the full photo:
measured on Big Ben, 285 KB, so about 2.8 MB for the list on a phone. A 96px square is 1.5 KB.

`questionThumbnailUrl` in `backend/src/config/cloudinary.js`:

```js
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

- **Input:** the photo's Cloudinary name (`cloudinary_id`), such as
  `world-quiz/development/questions/united-kingdom-q1`
- **Output:** an address. `cloudinary.url()` only builds text and sends no request, so it is
  instant and needs no network, and its test needs no fake Cloudinary
- **Each option becomes part of the address**, a **transformation**: `w_96`, `h_96`, `c_fill`
  (crop to fill the square rather than squash it), `f_auto` (WebP or AVIF where the browser takes
  them), `q_auto` (Cloudinary picks the compression). The SDK sorts them alphabetically:
  `c_fill,f_auto,h_96,q_auto,w_96`
- **Why 96px for a 44px picture:** a phone has two or three device pixels to each CSS pixel, so
  44px on screen needs about 88 to 132 real pixels to look sharp

The first request for a size makes Cloudinary cut it from the original and keep it; every request
after is served from its cache. Like a print shop where the order form is the address: the first
customer waits while it's printed, everyone after gets one off the stack.

**No version.** The full photo's address carries its version (`v1794872395`). This one doesn't, so
the SDK writes `v1` for a name with a folder, which Cloudinary serves as the latest. That is safe
because every upload gets a fresh random name (`photos.js`), so a replaced photo never answers at an
old address. A name without a folder gets no `v1` at all, which is why the round test, whose
questions are named `rounds-test`, expects none. That was checked by running the SDK on both shapes
before the test was written: a probe proves only the input it was run on.

In the summary, `roundSummary` adds one field beside `imageUrl`, from the `questions` row its query
already joins:

```js
thumbnailUrl: questionThumbnailUrl(question.cloudinaryId),
```

**Building an address isn't calling Cloudinary.** `backend.md` keeps uploads and deletes, which do
talk to Cloudinary, in `lib/photos.js`. Addresses are built in `config/cloudinary.js`, beside the
photo folder.

## 3. LevelBar: a component made when its second user arrived

Home has shown a bar to the next level since 4a. The round summary needs the same bar, so it moved
out of `Home.jsx` into `frontend/src/components/LevelBar.jsx`. It wasn't made a component in 4a
because, with one user, any "shared" design would have been a guess at what the second needs.

First, `levelProgress` in `lib/levels.js` also answers the level, with the backend's rule:

```js
level: Math.floor(starTokens / STARS_PER_LEVEL) + 1,
```

`Math.floor` rounds down: 0 to 99 stars is level 1, 100 to 199 level 2. Home gets its level from the
server, but the summary has to work one out for a moment the server never saved: the level before
the round, to decide whether to show Level up! (section 6).

Then the component:

```jsx
function LevelBar({ starTokens }) {
  const { level, needed, percent } = levelProgress(starTokens);
  return (
    <>
      <div role="progressbar" aria-label={`Progress to level ${level + 1}`} aria-valuenow={percent} ...>
        <div className="h-full rounded-full bg-teal" style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-2 text-sm text-muted">{needed} stars to level {level + 1}</p>
    </>
  );
}
```

- **One input, the stars.** If it took the level and the stars as two props, a caller could pass
  figures that disagree (140 stars, level 1). Working everything out from one number makes that
  impossible
- **`<>...</>` is a Fragment:** a component returns one thing, and a Fragment groups two elements
  without adding a wrapper `<div>` to the page, which could upset the card's spacing
- **Two `div`s:** the grey track, and the teal fill inside it. The width is worked out while the app
  runs, which Tailwind's classes can't know in advance, so it is an inline `style`
- **`role="progressbar"` and `aria-*`** tell a screen reader what the boxes are and how full

Home's thirteen lines became `<LevelBar starTokens={account.starTokens} />`, and its
`levelProgress` import and sum went, as an unused import fails lint. Checked in the browser on a new
account at 360px: `0` stars, `Level 1`, an empty bar, "100 stars to level 2", exactly as in 4a.

Walk-through, 140 stars: `levelProgress(140)` is `{ level: 2, needed: 60, percent: 40 }`, so the
fill is 40% wide and the line says "60 stars to level 3".

## 4. The play screen's pieces

Three components, none of which fetch anything or keep state. The play screen (section 5) owns the
round and hands each one its figures; given the same props, each always draws the same thing.

```text
┌ photo ──────────────────┐
│ PlayHeader              │  always: home, position, stars, streak
└─────────────────────────┘
┌ sheet ──────────────────┐
│ QuestionPanel           │  before the answer
│   — or —                │
│ ResultPanel             │  after it, never both
└─────────────────────────┘
```

Never both: keeping the answers on screen pushed Next off a 640px phone, the spec's reason for the
result panel.

### PlayHeader

`[⌂] 04 / 10        ★ 125  ▲ 4`, pinned over the photo with `absolute` (the photo's box is
`relative`) and lifted above it with `z-10`.

- `twoDigits` pads with `padStart(2, "0")`, so `04 / 10` and `10 / 10` are the same width and the
  line doesn't jump
- The home button is a `Link` with only an icon, so `aria-label="Home. Your round is saved"` names
  it for a screen reader and says that leaving loses nothing
- `sr-only` text is heard and not seen: the eye reads `★ 30`, a screen reader "30 stars". The icons
  are `aria-hidden`
- Stars teal, streak gold: coral means wrong and nothing else
- The stars and streak sit in a navy pill (`rounded-full bg-bg/60`), the same as the home button's
  circle. Added after the browser check: on a bright photo (Venice's white buildings) the dark
  gradient alone wasn't enough to read them. Like the dark band behind film subtitles over snow

### QuestionPanel

The question (`<h1>`), the hint box once asked for, the three answers, and the hint button until
it's used.

- `{hint && (...)}` draws the box only when `hint` has text
- Each answer calls `onAnswer(index + 1)`: the **button's number on screen**, never the answer's
  text. The server maps it through the round's shuffle, so the browser never knows which is right
- `key={index}` lets React tell the buttons apart between redraws; safe because a question's
  answers never reorder on screen
- `disabled={busy}` greys everything while a request is out
- The hint button says its cost, "halves the stars", so the choice is made knowingly

### ResultPanel

```js
function labelsFor(result) {
  if (!result.correct) return ["+0", "Streak reset"];
  const labels = result.firstTime
    ? [`+${result.baseTokens} ${result.hintUsed ? "with hint" : "first time"}`]
    : ["Seen before · no tokens"];
  if (result.streakBonus > 0) labels.push(`+${result.streakBonus} streak`);
  if (result.streak >= 2) labels.push(`▲ ${result.streak} in a row`);
  return labels;
}
```

No 10, 5 or 3 appears: every number is a field of the answer response (section 2). The browser
decides only the words. `hintUsed` is the one fact it adds, as it knows whether it showed the hint.

| The answer | Labels |
| --- | --- |
| Wrong | `+0`, `Streak reset` |
| Right, first time, 1st in a row | `+10 first time` |
| Right, first time, 4th in a row | `+10 first time`, `+5 streak`, `▲ 4 in a row` |
| Right with the hint, 3rd in a row | `+5 with hint`, `+5 streak`, `▲ 3 in a row` |
| Right, a repeat, 2nd in a row | `Seen before · no tokens`, `▲ 2 in a row` |

- One test, `result.correct`, picks teal or coral for the border, fill and headline; a tick or a
  cross is drawn too, so colour is never the only signal
- The tick and cross are lucide's `Check` and `X` icons, not the characters ✓ and ✕. Space Grotesk
  draws ✓ like a square-root sign, √, which the browser check caught. A character is drawn by
  whatever font the text uses; an icon looks the same everywhere. `strokeWidth={3}` matches the
  bold headline, and `flex items-center gap-2` lines the icon up with the words
- The names come from the answers on screen: `choice` is the button pressed, `correctChoice` the
  right one, which the server reveals only after the answer
- `whitespace-nowrap` keeps each label on one line; `flex-wrap` moves whole labels to the next
- `role="status"` makes a **live region**: a screen reader announces the result when it appears
- `autoFocus` on Next: the pressed button has gone, so focus would fall to the top of the page.
  A keyboard player lands on Next and presses Enter
- Only the last answer's response carries `summary`, so the button reads "See your results" then,
  and "Next question" before

## 5. The play screen

`frontend/src/pages/Play.jsx` owns the round. It fetches the question, sends the answers and the
hint, and hands the three pieces from section 4 their figures. The route is one line in `App.jsx`,
inside `RequireRole`, so only a logged-in player reaches it:

```jsx
<Route path="/play" element={<Play account={account} />} />
```

### The state it keeps, and what it doesn't

```js
const current = useApi("/rounds/current");      // the question on screen, from the server
const [answered, setAnswered] = useState(null); // the last answer's response
const [asked, setAsked] = useState(null);       // a hint asked for on this question
const [busy, setBusy] = useState(false);        // a request is out
const [message, setMessage] = useState(null);   // the last request's error
const inFlight = useRef(false);                 // the same, but readable at once
```

There is no "show the result" flag. Whether the result panel shows is **derived**:

```js
const result = answered?.position === round.position ? answered : null;
```

`answered` remembers which question it answered. After Next, `current.retry()` fetches question 5;
`answered` still says question 4, the positions differ, so `result` is `null` and the question panel
returns, with no flag to reset. A flag can be forgotten; a comparison can't be out of date. Like a
cloakroom ticket with the number on it: the attendant doesn't need to remember whose coat is whose.

`hint` works the same way: the server's hint if the question came with one (it was asked for before
a reload), or the one asked for here if it was for this question.

### One request at a time

```js
async function run(request) {
  if (inFlight.current) return;
  inFlight.current = true;
  setBusy(true);
  ...
  finally { inFlight.current = false; setBusy(false); }
}
```

`busy` disables the buttons, but only after React draws again. Two taps in the same frame both
arrive before that, and both would send an answer. A **ref** (`useRef`) is a box React doesn't
redraw for: writing `inFlight.current = true` takes effect on the very next line, so the second
tap finds it set and is dropped. State is for what the screen shows; a ref is for what code needs to
know straight away.

If the request fails, the message shows above the panel and the buttons come back. A 404 or 409
means the round moved on elsewhere (another tab, or given up), so it reads the round again.

### The three actions

- **`answer(choice)`** posts the button's number, then saves the response with the `position` it
  answered, the `choice`, and `hintUsed`, the one fact only the browser knows
- **`askHint()`** posts to `/hint` and saves the text with its position
- **`next()`** goes to the summary if the response carried one, passing `starTokens` in the router's
  `state` (section 6 uses it for Level up); otherwise it fetches the next question

### The layout

```text
main      h-dvh, a column at most 480px wide, centred
├── div   the photo: basis-72.5 (290px), shrinks to min-h-36 on a short screen
│   ├── img            object-cover fills the box without stretching
│   ├── gradient       dark at the top, so the header reads
│   └── PlayHeader
└── section  the sheet: -mt-7 overlaps the photo by 28px, rounded-t-3xl
    ├── the error, if any
    └── ResultPanel or QuestionPanel
```

- **`h-dvh`** is the height of the screen as it is now. On a phone, `100vh` counts the space under the
  browser's address bar, which would push Next off the bottom
- **`basis-72.5 shrink`**: the photo asks for 290px, but gives way before the sheet does, down to
  144px. The sheet is `shrink-0`, so the answers and Next always fit
- **`grow`** on the sheet takes the space left, and `mt-auto` on the bottom button pins it there

The header's stars are `answered?.starTokens ?? account.starTokens`: the total from the last answer,
or the account's before any. Its streak is the answer's while the result shows, otherwise the
round's.

### The browser check

Ten checks at 360 × 640 on a new account, then 1280 × 800:

| # | Did | Saw |
| --- | --- | --- |
| 1 | Play from home | `01 / 10`, photo 290px tall, sheet at 262, no scroll |
| 2 | Right, first time | `+10 first time`, header `10` and `▲ 1`, focus on Next |
| 3 | Next, right | a new photo; `▲ 2 in a row` |
| 4 | Hint, then right | the teal hint box; `+5 with hint`, `+5 streak`, `▲ 3 in a row`, 30 stars |
| 5 | Wrong | coral, "You picked Lake Rila. It's Lake Lugano.", `+0`, `Streak reset` |
| 6 | A repeat | `Seen before · no tokens`, stars stay 30 |
| 7 | Reload | the same question and photo |
| 8 | Home, then Continue | "5 of 10 answered · 30 stars so far", then back to question 6 |
| 9 | Backend stopped, answer | "Something went wrong. Please try again.", nothing saved; restarted, the answer went through |
| 10 | 1280 × 800 | a 480px column, centred |

Check 6 needed a repeat on demand: a short script gave the account a finished round in which the
question was already answered right, so the server counted it as seen before.

The screenshots found the two problems fixed in section 4: the tick drawn as √, and the stars hard to
read over a bright photo. Both were checked again after the fix, on a phone and a laptop.

## 6. The round summary

The page after a round ends, at `/rounds/6`. Four new files and two one-line changes:

```text
lib/outcomes.js            outcomeOf(): right, hint, wrong or unanswered
components/RoundSquares    the row of ten squares, and its key
components/ReviewList      one row per question: photo, answer, why, stars
pages/RoundSummary         the page: fetches GET /rounds/:id, puts them together
App.jsx                    the /rounds/:id route
pages/Home.jsx             Give up hands over the stars, like Play's last Next
```

### outcomeOf: one rule, two users

```js
export function outcomeOf({ correct, hintUsed }) {
  if (correct === null) return "unanswered";
  if (!correct) return "wrong";
  return hintUsed ? "hint" : "right";
}
```

The squares pick a colour from it and the review list picks words, so the four-way rule lives once,
as `tokenParts` does on the backend.

**The order matters.** `correct` is `true`, `false` or `null` (never answered), and `!null` is `true`
just like `!false`. With the `!correct` line first, every unanswered question would come out wrong.
So `null` is caught first, with `===`, which matches it exactly. Like marking papers: the first
question is "did they write anything?", and only then "is it right?"

### RoundSquares: lookup tables instead of ifs

```js
const SQUARES = {
  right: "bg-teal text-bg",
  hint: "bg-teal text-bg inset-ring-3 inset-ring-gold",
  wrong: "bg-coral text-bg",
  unanswered: "bg-white/10 text-muted",
};
```

`SQUARES[outcome]` picks a square's classes in one step; `SWATCHES` does the key's dots and `NAMES`
the words. A fifth outcome one day would be a line in each table, not a new branch.

- **`inset-ring-3`** draws the hint's gold ring inside the square's edge, so it stays the same size
  as the others
- **`flex-1`** shares the row equally among the ten, at any width
- **The key** always lists right, with hint and wrong, and adds "not answered" only when a square
  needs it, which only a given-up round can:
  `Object.keys(NAMES).filter((outcome) => outcome !== "unanswered" || outcomes.includes(outcome))`
- **For a screen reader**, each square says "Question 4: wrong" in `sr-only` text. The key is
  `aria-hidden`, because it would only repeat what each square already says

Like a football team's results as a row of W, D and L boxes: the season's shape at a glance, with the
match reports underneath.

### ReviewList: the match reports

```text
[photo]  The Great Sphinx                       +10
         Egypt · with hint · streak bonus
```

- **The photo** is the 96px `thumbnailUrl` from section 2, shown at 44px. `width` and `height` hold
  its space before it loads, `loading="lazy"` waits until the row is near the screen, and
  `alt=""` marks it as decoration, as the name beside it says what it is
- **The first line** is `correctAnswer ?? question.text`. `??` takes the left side unless it's
  `null`, and the server sends `null` for an unanswered question, so its answer stays secret for a
  later round and the row shows the question instead
- **The second line** is `reasonFor`: "Not answered", "You picked Lake Rila", or the country with
  "seen before", "with hint" and "streak bonus" as they apply. It says why a figure is what it is:
  the Sphinx's +10 is 5 for the hint plus the streak's 5
- **`min-w-0` with `truncate`**: a flex item won't shrink below its content without `min-w-0`, so a
  long line would push the stars off the row; with it, the line ends in "…"
- **The stars** are a fixed `w-10`, so they line up down the list

Like an itemised bank statement: the squares are the balance, this is each line with its
description.

### RoundSummary: the page

It fetches `GET /rounds/:id` with `useApi`, reading the id from the address with `useParams()`.

- **404 or 400 shows the 404 page.** The server answers 404 for another player's round or one still
  in play, and 400 for an id that isn't a number; to the player, all three are "no such page"
- **`refreshAccount()` on arrival**, as Home does: the round changed the stars
- **Play again** posts a new round, then goes to `/play`. `busy` stops a double tap starting two

#### Level up! without a saved "before"

The server never saved the stars before a round. The page works them out:

```js
const starTokens = ended?.starTokens ?? account.starTokens;
const levelUp = ended ? level > levelProgress(starTokens - round.tokensEarned).level : false;
```

The stars after, less what the round earned, are the stars before. If that's a lower level than
now, the round crossed a line.

`ended` is the router's **state**: a small package handed to the next page with
`navigate(path, { state })`, kept with that history entry, so it survives a reload. Two pages hand it
over, both with the stars just after the round:

- Play's "See your results", from the last answer's `starTokens`
- Home's Give up, from `account.starTokens`, which Home re-reads each time it opens. Giving up awards
  nothing, so that figure already includes the round

**Why only with `ended`:** an old round opened later sees `account.starTokens` including every round
since, and taking this round's stars off that proves nothing. So there's no badge rather than a
wrong one. Like a till receipt: printed at the till with "You've reached Gold!", but a copy asked for
a month later shows the purchases, not the message.

Walk-through, the given-up round from the check: 105 stars handed over, the round earned 35.
`levelProgress(105).level` is 2, `levelProgress(70).level` is 1, 2 > 1, so the gold badge shows.

#### The route

```jsx
<Route path="/rounds/:id" element={<RoundSummary account={account} refreshAccount={refreshAccount} />} />
```

`:id` is a **route parameter**: the colon makes that part of the address a blank, filled by
`/rounds/6` with the text `"6"`. It sits inside `RequireRole`, so only a logged-in player gets in,
and the server still checks the round is theirs. Like a hotel directory, "rooms 1 to 300: lift B",
with the key card still checked at the door.

### The icons again

The plan drew a wrong square, a wrong row and the level card's stars with the characters ✕ and ★.
After section 4's √, all three became lucide icons (`X`, `Star`), with `sr-only` "stars" where a
screen reader needs the word. One icon set, the same in every font.

### The browser check

| # | Did | Saw |
| --- | --- | --- |
| 1 | Opened a finished round | 8 / 10, +70; gold rings on the two hint squares; no "not answered" in the key; no badge |
| 2 | Play again, three right | a new round; 105 stars |
| 3 | Home, Give up | "Round given up", 3 / 10, +35, seven grey squares, "not answered" in the key and on the rows |
| 4 | The level card | Level 2 with **Level up!**: 105 − 35 = 70 was level 1 |
| 5 | Reload | the badge stays: the state is kept with the history entry |
| 6 | The address opened fresh | Level 2, no badge |
| 7 | `/rounds/abc`, `/rounds/1` | the 404 page |
| 8 | 1280 × 800 | a centred 480px column |

The first test of "opened fresh" went to the same address the browser was already on. The browser
treats that as a reload and kept the state, so the badge showed. Going Home first, then to the
address, made a new history entry with no state, which is the case the rule is for.

## 7. How it connects: one answer, end to end

A real answer from the check: round 8, question 3, the Empire State Building. The player has 90
stars and two right in a row, and taps the second button.

```text
QuestionPanel   onAnswer(2)
Play            answer(2) → run(): inFlight set, busy on
lib/api.js      fetch POST /api/v1/rounds/current/answer   body {"choice":2}, the sid cookie
Vite :5173      /api is proxied → localhost:5600
Express         helmet → Arcjet → express.json → cookieParser
rounds router   requireAuth → requireRole('user') → validate(answerSchema)
answerQuestion  button 2 → the real answer, right; streak 3; first time
scoring.js      tokenParts → { baseTokens: 10, streakBonus: 5 }; tokensFor → 15
Postgres        one batch: save the answer, stars 90 → 105, finish the round if done
                ← { data: { correct, correctChoice: 2, tokensEarned: 15, ..., streak: 3, starTokens: 105 } }
Play            setAnswered({ ...data, position: 3, choice: 2, hintUsed: false }); busy off
ResultPanel     ✓ Correct!  +10 first time  +5 streak  ▲ 3 in a row
PlayHeader      ★ 105  ▲ 3
```

Step by step:

1. **`QuestionPanel`** knows only that its second button was pressed, and calls `onAnswer(2)`.
   It never knew which answer was right
2. **`Play`'s `answer(2)`** goes through `run()`. `inFlight.current` is false, so it's set at once
   and the request goes; a second tap now would be dropped. `setBusy(true)` greys the buttons at
   the next draw
3. **`api()`** sends `POST /api/v1/rounds/current/answer` with `{"choice":2}`. The browser adds the
   `sid` cookie by itself, because the request goes to the page's own address
4. **Vite's proxy**: in development the page comes from port 5173 and the API runs on 5600. Vite
   forwards anything starting `/api`, so the browser sees one origin. In production Express serves
   both, and nothing in the code changes
5. **Express** runs its middleware in order: security headers, Arcjet, the JSON body parsed into
   `req.body`, the cookie read. Then the rounds router's guards: `requireAuth` looks the session up
   and sets `req.user`, `requireRole('user')` turns away an admin, and `validate` checks `choice` is
   a whole number from 1 to 3
6. **`answerQuestion`** finds the player's active round and the question they opened. The round's
   `answer_order` maps button 2 to the real answer number, which matches the right one. The streak
   goes from 2 to 3, and the player has never answered this question right before, so it's their
   first time
7. **`tokenParts`** turns those facts into 10 for a first time and 5 for the streak; `tokensFor`
   adds them: 15
8. **The database**, in one batch, so all or nothing: the answer is saved only if the question is
   still unanswered (the guard against a double submit), the 15 are added to the score in the same
   statement, and the round is finished only if no question is left. 7 are, so it stays active
9. **The response** carries every figure the screen needs, `starTokens: 105` included, so the
   browser never adds anything up
10. **Back in `Play`**, `setAnswered` saves it with `position: 3`. React draws again: `answered`'s
    position matches the question on screen, so `result` is set and `ResultPanel` replaces the
    question. `labelsFor` turns the figures into three labels, Next takes the focus, and
    `PlayHeader` reads 105 from `answered.starTokens` and 3 from `result.streak`

Two numbers cross the network: the button, out, and the facts, back. The browser picks the button,
the server decides everything else.

## 8. Check yourself

1. The result panel shows when `answered.position === round.position`, not from a `showResult`
   flag. What would go wrong with the flag after pressing Next?
2. Two taps land in the same frame. What drops the second one, and why isn't `busy` enough?
3. Why does `outcomeOf` test `correct === null` before `!correct`?
4. A player opens `/rounds/8` from their history a week later. That round took them past 100 stars.
   Why is there no Level up! badge, and why is that the right call?
5. The streak bonus is to become 10 stars. Which file changes, and which screens follow without
   being touched?

### Answers

1. The flag would have to be set back to false at the right moment, every time. Forget it once
   (say, when the next question fails to load) and the old result stays on screen over a new
   question. The comparison can't go stale: once the next question arrives, the positions differ
   and the panel goes by itself
2. `inFlight`, a ref. `busy` is state, and a state change only takes effect at React's next draw,
   so both taps can run before the buttons are disabled. A ref changes the moment it's written, so
   the second tap finds it set
3. `correct` is `null` for a question never answered, and `!null` is `true`, the same as `!false`.
   Tested first, `!correct` would count every unanswered question as wrong
4. Without the router's state, the page only has the account's stars now, which include every round
   since. Taking round 8's stars off that number says nothing about the level before round 8. Rather
   than guess, it shows no badge: a missing badge is harmless, a wrong one isn't
5. `STREAK_BONUS` in `backend/src/lib/scoring.js`, and the scoring tests' expected totals. The
   result panel's `+10 streak`, the header's stars, and the summary's rows and total all follow,
   because each shows figures the server sent
