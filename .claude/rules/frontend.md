# Frontend Rules

## Stack constraints

- React 19 with Vite 8, React Router 7, Tailwind CSS v4 through `@tailwindcss/vite`
- Plain JSX, no TypeScript
- Icons: lucide-react only
- No other UI or state libraries without Slav's approval

## Layout

```text
frontend/
├── index.html            page shell; React mounts into #root
├── vite.config.js        React + Tailwind plugins; /api proxied to the backend
└── src/
    ├── main.jsx          mounts <App /> inside StrictMode and BrowserRouter; loads the fonts
    ├── App.jsx           the routes and the account they share
    ├── App.css           @import "tailwindcss"; the tokens under @theme
    ├── lib/              api.js (api, ApiError, fieldErrors), roles.js, levels.js, outcomes.js
    ├── hooks/            useApi.js, useAccount.js
    ├── components/       Screen, Button, FormField, AuthCard, GuestOnly, RequireRole, LevelBar,
    │                     PlayHeader, QuestionPanel, ResultPanel, RoundSquares, ReviewList
    └── pages/            Login, SignUp, Home, Play, RoundSummary, NotFound
```

## Styling

- Tailwind v4 has no config file: the tokens are `@theme` in `App.css`, from
  `docs/superpowers/specs/2026-11-23-visual-direction-design.md`. Each colour has one meaning:
  teal right and the main action, coral wrong and destructive, gold the streak and level up.
  The text colour is `ink`
- Space Grotesk (`font-display`) for headings and figures, Inter (the default) for the rest,
  both from `@fontsource-variable`
- Play screens sit in `Screen`, a column about 480px wide on anything wider than a phone
- The play screen leaves `Screen` for its own column, so the photo can run edge to edge; it is
  `h-dvh`, and the photo shrinks before the sheet does
- Marks are lucide icons, not characters (✓ ✕ ★): Space Grotesk draws ✓ as √, and a screen reader
  names a character aloud. An icon is `aria-hidden`, with `sr-only` words where the meaning needs
  saying

## Talking to the API

- Relative URLs only (`/api/v1/...`): Vite proxies them in development, and Express serves the app
  from the same origin in production
- Read `error.message` from failed responses; the API always uses `{ error: { message } }`
- Every request goes through `api()` in `lib/api.js`; GETs a page shows go through `useApi`. The
  account lives in `useAccount`, called once in `App.jsx`

## Commands

Run from `frontend/`: `npm run dev`, `npm run build`, `npm run lint`, `npm run preview`.
