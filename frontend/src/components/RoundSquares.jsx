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
