// How one question in a round went: right, right with the hint, wrong, or never answered
export function outcomeOf({ correct, hintUsed }) {
  if (correct === null) return "unanswered";
  if (!correct) return "wrong";
  return hintUsed ? "hint" : "right";
}
