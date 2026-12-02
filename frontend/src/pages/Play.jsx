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
      <div className="relative min-h-36 shrink grow-0 basis-72.5 overflow-hidden">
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
