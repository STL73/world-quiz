import { ArrowRight, Check, X } from "lucide-react";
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
        <p
          className={`flex items-center gap-2 font-display text-[26px] font-bold ${result.correct ? "text-teal" : "text-coral"}`}
        >
          {result.correct ? (
            <Check className="size-7" strokeWidth={3} aria-hidden="true" />
          ) : (
            <X className="size-7" strokeWidth={3} aria-hidden="true" />
          )}
          {result.correct ? "Correct!" : "Not this time"}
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
