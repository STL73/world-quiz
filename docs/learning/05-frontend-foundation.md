# 05 — The frontend's foundation

Phase 4a: log in, sign up and the player's home screen, in the Night explorer look, and the two API
changes home needs. Phase 4b builds the play screens on top of it, and 4c the admin screens.

## 1. What 4a builds, and how 4b and 4c continue it

4a is the floor the other two stand on. Most of it isn't a page at all:

| Layer | Files | Reused by |
| --- | --- | --- |
| The look | `App.css` tokens, the two fonts | every screen |
| Talking to the API | `lib/api.js`, `hooks/useApi.js` | every request in 4b and 4c |
| Who is logged in | `hooks/useAccount.js`, `lib/roles.js` | every page, through `App.jsx` |
| Shared pieces | `Screen`, `Button`, `FormField` | every form and play screen |
| Guards | `GuestOnly`, `RequireRole` | 4c wraps the admin pages in `RequireRole role="admin"` |
| Pages | `Login`, `SignUp`, `Home`, `NotFound` | — |

Home already sends players to addresses that don't exist yet, and they show `NotFound` until
then: Play and Continue to `/play` and Give up to `/rounds/:id` (4b), an admin to `/admin` (4c).
4b's round summary reuses `levelProgress` for its level bar.

The backend gained two things for home (section 2): every account answer carries `starTokens` and
`level`, and `GET /rounds/saved` reads a saved round without opening a question.

## 2. The API changes

### Stars and level on every account

Home shows the player's stars and level, and until now no route a player could call sent them:
`/auth/me` answered only the account, and the total arrived only inside an answer's response. Now
sign-up, login and `/me` all answer the same account, with two more fields.

`accountFor(user)` in `backend/src/lib/accounts.js`:

```js
export async function accountFor(user) {
    const [score] = await db.select({ starTokens: scores.starTokens }).from(scores).where(eq(scores.userId, user.userId));
    const starTokens = score?.starTokens ?? null;
    return { ...publicUser(user), starTokens, level: starTokens === null ? null : levelFor(starTokens) };
}
```

- **In:** a user row. **Out:** the five safe fields of `publicUser`, plus `starTokens` and `level`
- `const [score] = ...` takes the first row out of the list Drizzle always returns
- `score?.starTokens ?? null`: a player has one score row; an admin has none, so `score` is
  `undefined`, `?.` stops the read from crashing, and `?? null` turns the `undefined` into `null`.
  JSON has no `undefined`: a field set to it disappears from the response
- The level is worked out each time with `levelFor` (`Math.floor(stars / 100) + 1`), never
  stored, so it can't disagree with the stars

Walk-through, a player with 250 stars:

```text
query         → [ { starTokens: 250 } ]
starTokens    → 250
levelFor(250) → Math.floor(2.5) + 1 = 3
answer        → { userId, name, email, role, createdAt, starTokens: 250, level: 3 }
```

An admin: the query gives `[]`, so both fields are `null`.

**Why not change `publicUser` instead?** It stays a plain copy with no database call. The admin
player list uses it too and already reads every player's stars in one joined query; a query inside
`publicUser` would add one per row.

**Why all three routes?** The frontend keeps whichever account arrived last. If login answered a
different shape from `/me`, home would show no stars until the next reload.

In `routes/auth.routes.js` each route answers `await accountFor(...)`. `await` is needed because
`accountFor` asks the database and returns a promise; without it the response would send the
promise, which becomes `{}` in JSON. `/me` became `async`, since `await` only works inside an
`async` function. No `try/catch`: Express 5 hands a thrown error to `errorHandler`.

**The tests** (`tests/auth.test.js`, `describe('stars and level')`) were written first and seen to
fail, each on its first check, because the fields were missing:

1. A new player: `starTokens: 0, level: 1` on sign-up and on `/me`
2. 250 stars set straight in the database: level 3 on `/me` and on a fresh login. 250 is in the
   middle of a level, so an off-by-one at 200 or 300 can't slip past
3. An admin: `null` for both, on login and on `/me`

**Analogy:** `publicUser` is the ID card. `accountFor` is the ID card plus a look in the scores
drawer before handing it over. Admins have no folder in that drawer, so their space says "none".

### A saved round, read without opening a question

Home needs to know whether a round is in play, to show Play or Continue and Give up. The obvious
route, `GET /rounds/current`, can't be used: the first time it's called for a question it records
`shown_at`, and that is what lets the question be answered (the guard against a second click
landing on the next question unseen). Home calling it would open a question nobody saw, and later
give timed rounds a wrong start time. So `GET /rounds/saved` only reads.

`savedRound(userId)` in `backend/src/lib/rounds.js`:

1. Finds the player's active round, by id only. None: answers `null`
2. Reads that round's ten `round_questions` rows, with no join to `questions`, so no photo, text or
   answer can leak
3. Counts: `filter` keeps the answered rows, `.length` gives `answered`, and `reduce` adds up their
   `tokensAwarded`, starting from 0

Walk-through, one right answer and nothing opened since:

```text
rounds            → [ { roundId: 812 } ]
round_questions   → 10 rows
  position 1      answeredAt: 16:40:02   tokensAwarded: 10
  position 2      answeredAt: null       shownAt: null
  positions 3–10  answeredAt: null
answer            → { roundId: 812, answered: 1, total: 10, tokensEarned: 10 }
```

It doesn't reuse `currentRound`, which writes `shown_at`, or `activeRound`, which answers 404 for
no round and joins the full questions. `total` comes from the rows, so a shorter round still reads
right.

The route in `routes/rounds.routes.js` answers `{ data: await savedRound(req.user.userId) }`. The
router's `use(requireAuth, requireRole('user'))` already guards it, and `req.user` comes from the
session cookie, so a player only ever sees their own round. `null` with 200, not a 404: for home,
no round is a normal answer.

**Route order.** Express uses the first route that fits, top to bottom, and `/:id` fits any one
word. Before `/saved` existed, `/rounds/saved` reached `/:id` with `id = "saved"`, whose number
check answered 400: that was the failing test's status. Every named path goes above `/:id`.

**The tests** (`tests/rounds.test.js`, `describe('the saved round')`):

1. Start a round, answer question 1 directly (not through `answer()`, which would open question
   2), then `/saved` must equal `{ roundId, answered: 1, total: 10, tokensEarned: 10 }` exactly,
   and question 2's `shown_at` must still be empty
2. A new player: 200 and `data: null`

**Analogy:** `GET /current` opens the next exam paper and starts its clock. `GET /saved` reads the
tally on the front of the folder without breaking the seal.

## 3. The look: tokens and fonts

### `@theme` in `App.css`

Tailwind v4 keeps its configuration in the CSS. Each variable inside `@theme` becomes a normal CSS
variable and a set of classes named after it: `--color-teal` gives `bg-teal`, `text-teal`,
`border-teal`, and `border-teal/40` for teal at 40% opacity.

| Token | Value | Means |
| --- | --- | --- |
| `bg` | `#0b1424` | The page, with a `glow` of `#173a5e` at the top left |
| `surface` | `#0f1d33` | The answer sheet and panels |
| `ink` | `#e8f1ff` | Main text |
| `muted` | `#8ea3c0` | Secondary text and labels |
| `teal` | `#3ee6c4` | A right answer, the main button, progress, stars |
| `coral` | `#ff7a59` | A wrong answer, Delete |
| `gold` | `#ffd166` | The streak, level up, the hint marker |

The spec calls the text colour `text`; here it's `ink`, because the class would have been
`text-text`. `--font-sans` (Inter) is the default for every page, and `--font-display` (Space
Grotesk) gives the `font-display` class for headings and numbers.

**Analogy:** `@theme` is the house's paint chart. Each colour is named once, and every room asks for
"teal" by name rather than mixing `#3ee6c4` again.

### The base layer

`@layer base` holds the rules with the lowest priority, so any class on an element still wins.

- `body` gets the navy, a radial glow centred 30% across the top, `ink` text and Inter.
  `min-height: 100dvh` follows a phone's address bar as it slides in and out, where `vh` leaves a
  gap
- `:focus-visible` draws one teal ring for the keyboard. `:focus` would also flash it on every tap
- **Reduced motion:** anyone whose device asks for less motion gets every animation and transition
  cut to 0.01ms, on every screen, including ones not yet built. It came from the PHP version's
  landing styles, the one piece of its 4,978 lines adopted at this point (2026-12-01)

### What else the PHP CSS offered

Its colours (a purple navy, periwinkle, emerald and red) would put a second "right" beside teal and
a second "wrong" beside coral, so none came back. Its champagne `#e8c389` was compared with gold in
the browser: both pass contrast easily (10.13 and 11.71 on the sheet), but champagne reads as beige
on a small chip and sits closer to coral and muted in brightness, so gold stayed. Its motion curves
and shadows join `@theme` in the task that first uses them; its disabled-button style goes into
`Button` in Task 7.

### The fonts

`main.jsx` imports `@fontsource-variable/inter` and `@fontsource-variable/space-grotesk`. The imports
name nothing: each brings in a CSS file of `@font-face` rules, and Vite copies the `.woff2` files
into the build. The build holds 10 of them, one per alphabet (Latin, Cyrillic, Greek and so on), and
the browser downloads only the alphabets a page uses. Space Grotesk isn't fetched until a heading
uses `font-display`.

They come from npm rather than Google Fonts because helmet's security policy lets the page load
fonts only from its own address, and because a Google font sends every visitor's address to Google.

### Checked

- `npm run build`: 10 `.woff2` files, and the reduced-motion rule in the built CSS. Lint clean
- In the browser: `Inter Variable` loaded; `body` has the navy, the glow and `ink`
- The setup-check page paints its own `bg-slate-950` over the body, which hides the glow until
  Task 8 replaces it. With that background removed in the browser, the glow shows
- With reduced motion emulated, a 300ms transition and an endless 2s animation become 0.00001s and
  run once

## 4. `lib/api.js`: one request, three endings

Every call to the backend goes through `api(path, { method, body })`. It adds `/api/v1`, sends a
body as JSON with its `Content-Type`, and answers the parsed reply or throws an `ApiError`.

| Ending | Example | What the page gets |
| --- | --- | --- |
| No connection | A phone in a tunnel | `ApiError`, status 0, "Can't reach the server…" |
| Refused | Wrong password, a taken name, rate limited | `ApiError` with the server's status and message |
| Success | Logged in | The reply, `{ data }` |

`fetch` throws only when no reply came at all; a 404 or 500 is still a reply, so `response.ok`
(200–299) decides. A 204 has no body to read, and a reply that isn't JSON (Vite's HTML 502 when
the backend is off) falls back to "Something went wrong".

`ApiError` extends `Error` with `status`, which lets `useAccount` log out only on a 401, and
`details`, the problems by field.

### `fieldErrors`, with a taken name

The server answers 409 with
`details: [{ path: "body.name", message: "This player name is taken. Please choose another." }]`.
`fieldErrors` strips `body.` and builds `{ name: "This player name is taken. Please choose another." }`,
so the form shows `errors.name` under the name field. With no details it answers `{}`.

There's no `credentials: "include"`: the page and the API share one origin, where the browser sends
the `sid` cookie by itself.

**Analogy:** the post room. Pages hand over letters; the post room knows the address and how to read
a returned one.

Checked with `fetch` stood in: 200 gives the data, 204 gives `null`, the 409 gives the field error,
an HTML 502 gives the fallback message, and no connection gives status 0.

## 5. The hooks: `useApi` and `useAccount`

A hook is a function starting with `use` that a component calls to borrow React's abilities:
remembering values between draws (`useState`) and acting after a draw (`useEffect`). A custom hook
bundles them into one reusable piece.

### `useApi(path)`

```js
const { payload, loading, error, retry } = useApi("/rounds/saved");
```

**The key.** `key` is `` `${attempt}:${path}` ``, the request wanted now. Every answer is stored with
the key of the request it answers, so `loading` is simply "the answer I hold isn't for the request
I want", and an error shows only if it belongs to the current request. There's no loading state to
switch on and off, and no `setState` called straight away inside the effect.

**The effect** runs after the first draw and whenever `path` or `attempt` changes. A failure keeps
the last good payload beside the error.

**The `latest` flag.** The function an effect returns is its clean-up, run before the effect runs
again. It switches off the previous request's `latest`, so a slow old answer can't overwrite a
newer one:

```text
path = "/a"   request A ───────────────────── answer A (slow): ignored
path = "/b"   clean-up: A's latest = false
              request B ────── answer B (fast): shown
```

**`retry`** bumps `attempt`, which makes a new key for the same path: the effect runs again,
`loading` turns true and the old error disappears. `useCallback` keeps it the same function between
draws.

**Walk-through.** Home asks for `/rounds/saved`: first `loading` is true and `payload` is `null`.
The answer `{ data: null }` means no saved round, so home shows Play; `{ data: { roundId: 812,
answered: 3, total: 10, tokensEarned: 20 } }` shows Continue and Give up; no connection gives
`error.status` 0 and Try again. `payload` is the whole reply, so "no round" is `payload.data ===
null`, not `payload === null`, which means "not loaded yet".

**Analogy:** a waiter who can always say "still cooking", "here it is" or "the kitchen's out, shall
I ask again?"

### `useAccount()` and `homeFor(role)`

`App.jsx` calls `useAccount()` once and passes the account and its handlers down as props. Each call
to a hook gets its own state, so pages calling it themselves would each hold a different account.

| Piece | What it does |
| --- | --- |
| `account` | The account from `/auth/me`, or `null` |
| `accountLoaded` | `false` until the first `/me` answers, so a refresh doesn't flash the log in page |
| `refreshAccount` | Asks `/me` again. Only a 401 clears the account; no connection, a 500 or a 429 keeps it |
| `login`, `signUp` | Post the form's fields and store the account. A refusal is thrown back to the form |
| `logout` | Posts logout and clears the account even if the request fails |

`refreshAccount` is wrapped in `useCallback` because Home lists it in an effect's dependencies: a
new function on every draw would make that effect run on every draw.

**Walk-through, a refresh while logged in:** `account: null, accountLoaded: false` (nothing shown),
then `/me` answers `{ data: { name: "Slav", role: "user", starTokens: 0, level: 1, ... } }`, then
`.finally` sets `accountLoaded`, and home appears once. With an expired cookie `/me` answers 401 and
log in appears instead.

`lib/roles.js` holds `homeFor(role)`: `"/admin"` for an admin, `"/"` for anyone else. `GuestOnly` and
`RequireRole` both use it, so the rule lives in one line. It only picks a page to show; the server's
`requireRole` decides what anyone may do.

**Analogy:** reception checks your badge once and tells each department who you are; the sign at the
staff entrance says where you go, and the locks are on the server.

## 6. The shared components

A component is a capitalised function that returns JSX. Its props arrive as one object, pulled
apart by destructuring (`{ className = "", children }`), and `children` is whatever sits between its
tags.

### `Screen`

The play screens' `<main>`: `w-full` on a phone, `max-w-120` (480px) and `mx-auto` on anything
wider, `min-h-dvh`, and a vertical flexbox so a page can push its buttons down with `mt-auto`.
One column for every play screen, so the width can't drift between them.

### `Button`

Three looks, each tied to a colour's meaning: `primary` (teal, one per screen), `quiet` (white at 6%
with a 14% border) and `danger` (coral). `type="button"` is the default, because a plain button
inside a form submits it. `...props` gathers every other prop (`onClick`, `disabled`, `children`)
and spreads it onto the real `<button>`. `min-h-12` keeps a 48px tap target, and
`disabled:opacity-55 disabled:cursor-not-allowed` is the PHP version's disabled style, shown while a
form sends.

### `FormField`

`useId` gives each field its own id, which links the label to the input (tap the label, reach the
box) and the input to its message through `aria-describedby` (a screen reader reads them
together). `error ?? hint` puts the server's message in the hint's place, in coral. `aria-invalid`
does two jobs: it tells a screen reader the entry is wrong, and the `aria-invalid:` variant turns
the border coral, so the two can't disagree.

```text
Screen (the 480px column)
 └─ form
     ├─ FormField  Email
     ├─ FormField  Password   ← its error from fieldErrors()
     └─ Button     submit, disabled while sending
```

The build confirmed the classes the plan wasn't sure of: `max-w-120` is 30rem, `bg-white/6` is
`#ffffff0f` and `border-white/14` is `#ffffff24`. Tailwind v4 scans every source file, so a
component's classes are built before any page imports it.

## 7. Routing: `Routes`, nested routes, `GuestOnly` and `RequireRole`

`App.jsx` is the app's map. `<Routes>` reads the address and renders the `<Route>` that matches it
best; `path="*"` matches anything, so it only wins when nothing else fits, and shows `NotFound`.

`App` calls `useAccount()` once and hands its pieces down as props: `account` to the guard,
`login` to `Login`, `signUp` to `SignUp`. Each call to a hook makes its own state, so a second call
inside `Login` would be a second, separate account that the guard never sees.

`if (!accountLoaded) return null` draws nothing until `/auth/me` answers. Without it, a logged-in
player reloading `/login` would see the form for a moment before being sent on.

### Nested routes and `<Outlet />`

```jsx
<Route element={<GuestOnly account={account} />}>
  <Route path="/login" element={<Login login={login} />} />
  <Route path="/sign-up" element={<SignUp signUp={signUp} />} />
</Route>
```

The outer route has an `element` and no `path`: it's a wrapper. For `/login`, React Router renders
`GuestOnly`, and wherever `GuestOnly` puts `<Outlet />`, `Login` appears. One guard covers both
pages.

### `GuestOnly`

A doorman for visitors. No account: `<Outlet />`, the page. An account: `<Navigate>` to
`homeFor(account.role)`, `/admin` for an admin and `/` for anyone else (a player's role is
`"user"`). `replace` swaps the history entry instead of adding one, so Back from home doesn't land
on `/login` and bounce forward again.

This is also how a login leaves the form. `Login` only stores the account; the change redraws
`App`, the guard sees an account and redirects. One place decides where to go, so nothing races
it, and the same rule covers a fresh login, a fresh sign-up and a logged-in reload of `/login`.

`<Link to="/">` changes the address inside React. A plain `<a href>` would reload the whole app
from the server.

### `RequireRole`: the mirror of `GuestOnly`

```jsx
<Route element={<RequireRole account={account} role="user" />}>
  <Route path="/" element={<Home … />} />
</Route>
```

Three outcomes, each an early return: no account goes to `/login`, the wrong role goes to its own
start page (`homeFor`), the right role sees `<Outlet />`. An admin opening `/` lands on `/admin`
and Home never loads, so no `/rounds` request is sent.

Hiding a page isn't security. Anyone can change `account.role` in the developer tools; the guard
would let them through to a page whose every request fails, because the API's
`requireRole('user')` reads the role from the database through the session. The frontend guard
is for convenience, the backend guard for security.

Inside `RequireRole`, `account` is never `null`, so Home can read `account.starTokens` safely.

The two guards hand a visitor back and forth, and no form or button navigates by itself:

```text
<Routes>
 ├─ GuestOnly                 only when logged out
 │   ├─ /login     → Login
 │   └─ /sign-up   → SignUp
 ├─ RequireRole role="user"   only for a player
 │   └─ /          → Home
 └─ *              → NotFound
```

## 8. Log in and sign up

Both pages sit in `AuthCard`, a presentational frame: a title, a panel for `children` and a
`footer` line. It holds no state and knows nothing about logging in.

### Reading the form with `FormData`

```js
const form = new FormData(event.currentTarget);
form.get("email"); // whatever is typed in the input with name="email"
```

The browser already keeps what's typed, so no field needs its own `useState`; the form is read
once, when it's sent. The page keeps only three pieces of state: `errors` (by field), `message`
(general) and `busy`.

`noValidate` turns off the browser's own checks. The server is the only validator, so its wording
lives in one place, `validation/auth.js`. The hints ("8 to 72 characters.") state the rules before
typing, and an error takes the hint's place (`error ?? hint`) until the next try.

### The two kinds of failure

`handleSubmit` sends the form; on failure its `catch` sorts the `ApiError`:

| The server answers | `details` | Shown | Checked in the browser |
| --- | --- | --- | --- |
| 400 invalid input | yes | under each field, coral border | Empty login: "Enter your email address." and "Enter your password." |
| 400 Arcjet refuses the email | yes, `body.email` | under Email | `@mailinator.com`: "This email address can't be used…" |
| 409 email or name taken | yes | under that field | — |
| 401 wrong email or password | no | the coral box at the top | "Email or password is incorrect" |
| 429 rate limit, 0 no connection | no | the coral box | — |

The wrong-password message names neither field on purpose: saying which one was wrong would tell an
attacker the email has an account.

On sign-up, validation runs before Arcjet (on login it's the other way round, so the rate limit
counts every attempt). Name `ab`, password `short` and a mailinator email showed messages under
Player name and Password only: the request stopped before Arcjet looked at the email. With a
valid name and password, Arcjet's refusal appeared under Email.

`setBusy(false)` is only in the `catch`: on success the guard replaces the page, so there's nothing
to switch back on. While busy, the button is disabled and says "Logging in…", so a double tap
can't send two logins.

## 9. Home

### `levelProgress`: the remainder

```js
levelProgress(140); // { needed: 60, percent: 40 }
```

`140 % 100` is `40`, the stars into the current level. The server sends `level` itself
(`Math.floor(140 / 100) + 1`, level 2), so Home shows Level 2, the bar 40% full and "60 stars to
level 3". At 99 → 100 the bar empties: that's the level-up. Stars can't go below zero (a CHECK
constraint), which matters because `-30 % 100` is `-30` in JavaScript.

### The four states of the round section

```js
const round = saved.loading || saved.error ? undefined : saved.payload.data;
```

| State | `round` | Shown |
| --- | --- | --- |
| Loading | `undefined` | "Looking for a saved round…" |
| Failed | `undefined` | the error and Try again |
| No round | `null` | Play |
| Saved round | `{ roundId, answered, total, tokensEarned }` | Continue and Give up |

`undefined` means "not known yet"; `null` means "asked, and the answer is none". Play checks
`round === null`, so it can't appear while a round the player already has is still loading.
`GET /rounds/saved` answers `{ data: null }` with a 200 for no round, so "none" isn't an error.

### `run()`: one wrapper for every button

Play and Give up hand `run` their own request. `run` switches `busy` on, and on failure shows
the message and calls `saved.retry()`, so a stale page corrects itself: a round started on another
device makes Play fail with 409 "You already have a round in play", and the re-read swaps Play
for Continue and Give up.

With the server down, the re-read fails too. Both messages said "Something went wrong. Please try
again.", so the coral box hides while the round section shows its own failure (now also
`role="alert"`, so a screen reader still hears it), and Try again clears the old message.

### The rest

- `refreshAccount()` runs when Home opens: a round changes the stars, and Home should show the
  new number without a reload
- Give up asks first, in the page: Keep it sends nothing, the coral Give up sends
  `POST /rounds/current/abandon` and opens that round's summary at `/rounds/:id`
- The progress bar's `role="progressbar"` and `aria-value…` attributes make it "Progress to level
  2, 0%" to a screen reader instead of two coloured boxes; `sr-only` adds the word "stars" for
  the same reader without showing it
- `mt-auto` pushes the round section to the bottom of the column, where a thumb reaches
- `wrap-break-word` lets a 20-character name wrap instead of pushing the page sideways

## 10. How it connects: from pressing Log in to the stars on home

One login, followed through every file it touches. The player is `Check037948` with 0 stars.

```text
Login.jsx           handleSubmit: FormData → login({ email, password })
useAccount.js       login → api("/auth/login", { method: "POST", body })
lib/api.js          fetch("/api/v1/auth/login") with a JSON body
Vite (5173)         /api is proxied → http://localhost:5600   (Express itself in production)
app.js              helmet → securityMiddleware (Arcjet shield, bots) → express.json → cookieParser
auth.routes.js      POST /login: arcjetProtect(10 per 15 min) → validate(loginSchema)
                    → find the user by email → checkPassword against the bcrypt hash
sessions.js         startSession: a new token, its hash stored in sessions, Set-Cookie: sid (httpOnly)
accounts.js         accountFor(user): the public fields + the score row's starTokens + levelFor()
                    ← 200 { data: { name, role: "user", starTokens: 0, level: 1, … } }
lib/api.js          answers the parsed body
useAccount.js       setAccount(data)
App.jsx             draws again with the new account
GuestOnly.jsx       an account → <Navigate to={homeFor("user")} replace />, so "/"
RequireRole.jsx     role "user" matches → <Outlet />
Home.jsx            levelProgress(0) → 100 needed, 0%; useApi("/rounds/saved"); refreshAccount()
                    → ★ 0, Level 1, an empty bar, "100 stars to level 2", Play
```

Three things to notice in it:

- **The cookie is the login.** The browser keeps `sid` and sends it with every later request
  because the page and the API share one address (the proxy now, Express serving the app later).
  `httpOnly` means no script on the page can read it, the app's own included
- **The answer carries the stars.** `accountFor` is why home has the number at once. If login
  answered a different shape from `/me`, home would show no stars until a refresh
- **Nobody navigates by hand.** `Login` stores an account and stops. The guards move the page

The other direction, a failure: a wrong password stops at `checkPassword`, `AppError(401)` goes
to `errorHandler`, which answers `{ error: { message } }` with no `details`. `api()` throws it as
an `ApiError`, and `Login`'s `catch` puts the message in the coral box.

## 11. Check yourself

<details>
<summary>1. Why does home read <code>GET /rounds/saved</code> and not <code>GET /rounds/current</code>?</summary>

`/current` marks the next question as shown, which opens it for answering and would later spoil
a timed round's start time. Home only needs to know whether a round exists and how far it got, so
it reads the route that changes nothing.

</details>
<details>
<summary>2. After a successful login, which file sends the player to <code>/</code>, and why not <code>Login</code>?</summary>

`GuestOnly`. `Login` only stores the account; the change redraws `App`, and the guard sees an
account and renders `<Navigate>`. With one place deciding, nothing races it, and the same rule
also covers a sign-up and a logged-in reload of `/login`.

</details>
<details>
<summary>3. A wrong password shows in the box at the top; an empty email shows under the field. What decides which?</summary>

Whether the error has `details`. A 400 from validation lists problems by field, so `fieldErrors`
puts each one under its input. A 401 has no `details`, so the message belongs to the whole form.
The server never says which of email or password was wrong, so an attacker can't learn who has an
account.

</details>
<details>
<summary>4. Someone sets their <code>role</code> to <code>"admin"</code> in the developer tools. What can they do?</summary>

See empty admin pages and nothing more. `RequireRole` only decides what the browser draws. Every
admin request is checked by the API's `requireRole('admin')`, which reads the role from the
database through the session cookie, so each one answers 403.

</details>
<details>
<summary>5. In <code>Home</code>, why is "no round" <code>null</code> and "not known yet" <code>undefined</code>?</summary>

So Play can appear only when the server has said there is no round (`round === null`). With one
"empty" value for both, Play would also show while the saved round is loading or after the read
failed, and a player could start a second round while a saved one exists.

</details>
