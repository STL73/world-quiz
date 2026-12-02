import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { LogOut, Star } from "lucide-react";
import Button from "../components/Button.jsx";
import Screen from "../components/Screen.jsx";
import { useApi } from "../hooks/useApi.js";
import { api } from "../lib/api.js";
import { levelProgress } from "../lib/levels.js";

// The player's start page: their stars and level, and Play, or Continue and Give up for a saved round
function Home({ account, refreshAccount, logout }) {
  const navigate = useNavigate();
  const saved = useApi("/rounds/saved");
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const { needed, percent } = levelProgress(account.starTokens);
  // undefined while loading or after a failure; null when no round is in play
  const round = saved.loading || saved.error ? undefined : saved.payload.data;

  // A round changes the stars, so they are read again whenever Home opens
  useEffect(() => {
    refreshAccount();
  }, [refreshAccount]);

  // Runs one button's request. On failure its message shows and the saved round is read again
  async function run(request) {
    setBusy(true);
    setMessage(null);
    try {
      await request();
    } catch (error) {
      setMessage(error.message);
      setBusy(false);
      setConfirming(false);
      saved.retry();
    }
  }

  const play = () =>
    run(async () => {
      await api("/rounds", { method: "POST" });
      navigate("/play");
    });

  const giveUp = () =>
    run(async () => {
      const { data } = await api("/rounds/current/abandon", { method: "POST" });
      navigate(`/rounds/${data.roundId}`);
    });

  return (
    <Screen>
      <header className="flex items-center justify-between">
        <p className="font-display text-sm font-bold uppercase tracking-[0.2em] text-teal">World Quiz</p>
        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-semibold text-muted hover:text-ink"
        >
          <LogOut className="size-4" aria-hidden="true" />
          Log out
        </button>
      </header>

      <section className="mt-10">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">Explorer</p>
        <h1 className="mt-1 wrap-break-word font-display text-[26px] font-bold">{account.name}</h1>

        <div className="mt-6 rounded-3xl border border-white/10 bg-surface p-5">
          <div className="flex items-end justify-between">
            <p className="flex items-center gap-2 font-display text-[40px] font-bold leading-none text-teal">
              <Star className="size-7 fill-teal" aria-hidden="true" />
              {account.starTokens}
              <span className="sr-only">stars</span>
            </p>
            <p className="font-display text-sm font-bold">Level {account.level}</p>
          </div>
          <div
            role="progressbar"
            aria-label={`Progress to level ${account.level + 1}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            className="mt-4 h-2 overflow-hidden rounded-full bg-white/10"
          >
            <div className="h-full rounded-full bg-teal" style={{ width: `${percent}%` }} />
          </div>
          <p className="mt-2 text-sm text-muted">
            {needed} stars to level {account.level + 1}
          </p>
        </div>
      </section>

      <section className="mt-auto pt-10">
        {/* When the saved round can't be read either, its own message says the same thing */}
        {message && !saved.error && (
          <p role="alert" className="mb-4 rounded-xl border border-coral/40 bg-coral/10 px-4 py-3 text-sm text-coral">
            {message}
          </p>
        )}

        {saved.loading && <p className="text-center text-sm text-muted">Looking for a saved round…</p>}

        {saved.error && (
          <div className="text-center">
            <p role="alert" className="text-sm text-muted">
              {saved.error.message}
            </p>
            <Button
              look="quiet"
              onClick={() => {
                setMessage(null);
                saved.retry();
              }}
              className="mt-3"
            >
              Try again
            </Button>
          </div>
        )}

        {round === null && (
          <Button onClick={play} disabled={busy} className="w-full text-lg">
            Play
          </Button>
        )}

        {round && (
          <div className="rounded-3xl border border-white/10 bg-surface p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">Round in play</p>
            <p className="mt-1 font-display text-lg font-bold">
              {round.answered} of {round.total} answered ·{" "}
              <span className="text-teal">{round.tokensEarned} stars</span> so far
            </p>
            {confirming ? (
              <>
                <p className="mt-4 text-sm">Give up this round? You keep the stars it earned.</p>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <Button look="quiet" onClick={() => setConfirming(false)} disabled={busy}>
                    Keep it
                  </Button>
                  <Button look="danger" onClick={giveUp} disabled={busy}>
                    Give up
                  </Button>
                </div>
              </>
            ) : (
              <div className="mt-4 grid grid-cols-[1fr_auto] gap-3">
                <Button onClick={() => navigate("/play")} disabled={busy}>
                  Continue
                </Button>
                <Button look="quiet" onClick={() => setConfirming(true)} disabled={busy}>
                  Give up
                </Button>
              </div>
            )}
          </div>
        )}
      </section>
    </Screen>
  );
}

export default Home;
