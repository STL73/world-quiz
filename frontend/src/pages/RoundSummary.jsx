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
