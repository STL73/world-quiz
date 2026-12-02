import Screen from "./Screen.jsx";

// The frame of the log in and sign up forms: a title, one centred panel, and a line under it
function AuthCard({ title, footer, children }) {
  return (
    <Screen className="justify-center">
      <p className="text-center font-display text-sm font-bold uppercase tracking-[0.2em] text-teal">World Quiz</p>
      <h1 className="mt-2 text-center font-display text-[26px] font-bold">{title}</h1>
      <div className="mt-6 rounded-3xl border border-white/10 bg-surface p-5 shadow-[0_10px_30px_rgba(0,0,0,.45)]">
        {children}
      </div>
      <p className="mt-5 text-center text-sm text-muted">{footer}</p>
    </Screen>
  );
}

export default AuthCard;
