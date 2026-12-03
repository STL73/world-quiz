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
