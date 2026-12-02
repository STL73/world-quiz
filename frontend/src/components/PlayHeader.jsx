import { Link } from "react-router-dom";
import { House, Star } from "lucide-react";

const twoDigits = (number) => String(number).padStart(2, "0");

// The line over the photo: home, the question's position, the player's stars and the streak
function PlayHeader({ position, total, starTokens, streak }) {
  return (
    <header className="absolute inset-x-4 top-3.5 z-10 flex items-center justify-between font-display text-sm font-bold">
      <div className="flex items-center gap-3">
        <Link
          to="/"
          aria-label="Home. Your round is saved"
          className="grid size-9 place-items-center rounded-full bg-bg/60 text-ink hover:bg-bg/80"
        >
          <House className="size-4" aria-hidden="true" />
        </Link>
        <p>
          <span className="sr-only">Question </span>
          {twoDigits(position)} / {twoDigits(total)}
        </p>
      </div>
      {/* The pill keeps the figures readable over a bright photo */}
      <p className="flex h-9 items-center gap-3 rounded-full bg-bg/60 px-3">
        <span className="flex items-center gap-1 text-teal">
          <Star className="size-4 fill-teal" aria-hidden="true" />
          {starTokens}
          <span className="sr-only"> stars</span>
        </span>
        <span className="text-gold">
          <span aria-hidden="true">▲ </span>
          {streak}
          <span className="sr-only"> in a row</span>
        </span>
      </p>
    </header>
  );
}

export default PlayHeader;
