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
